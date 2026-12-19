import "server-only";
import type { gmail_v1 } from "googleapis";
import { getMeta, listMessageIds, pMap, type MsgMeta } from "../google";
import { senderDomain } from "../domain";
import { SERVICES, serviceByDomain, type ServiceDef } from "../services";
import { confidenceOf, lowerConfidence, nextPaymentDate } from "./rules";
import { isTrialText, parseAmount, parseCardLast4, parseCycleHint, subjectMatches } from "./parse";
import type { BillingCycle, NewSubscription } from "../types";

export type Progress = (p: { processed: number; total: number; found: number }) => void;

/** FR-04, FR-05 — баримтын имэйлээс захиалга задлах */
export async function scanSubscriptions(gmail: gmail_v1.Gmail, onProgress: Progress): Promise<NewSubscription[]> {
  const domains = SERVICES.flatMap((s) => s.domains);
  // Gmail-ийн q нь сервер талд шүүнэ — 60 секундын SLA-ийн гол арга (DEV_SPEC §7.2)
  const q = `from:(${domains.join(" OR ")}) newer_than:1y`;
  const ids = await listMessageIds(gmail, q, 200);
  onProgress({ processed: 0, total: ids.length, found: 0 });

  const byService = new Map<string, { def: ServiceDef; msgs: MsgMeta[] }>();
  let processed = 0;
  const found = () => [...byService.values()].filter((v) => v.msgs.some((m) => isReceipt(m, v.def))).length;

  await pMap(ids, 10, async (id) => {
    try {
      const m = await getMeta(gmail, id);
      const d = senderDomain(m.from);
      const def = d ? serviceByDomain(d) : undefined;
      if (def) {
        const entry = byService.get(def.name) ?? { def, msgs: [] };
        entry.msgs.push(m);
        byService.set(def.name, entry);
      }
    } finally {
      processed++;
      if (processed % 5 === 0 || processed === ids.length) onProgress({ processed, total: ids.length, found: found() });
    }
  });

  const out: NewSubscription[] = [];
  for (const { def, msgs } of byService.values()) {
    const sub = buildSubscription(def, msgs);
    if (sub) out.push(sub);
  }
  // FR-27 — started_at: 1 жилийн цонхоос гадуурх хамгийн эртний баримт. Зөвхөн id жагсаалт + 1 metadata.
  await pMap(out, 4, async (sub) => {
    const def = byService.get(sub.name)?.def;
    if (!def) return;
    try {
      const oldest = await oldestReceiptDate(gmail, def);
      if (oldest && (!sub.startedAt || oldest < sub.startedAt)) sub.startedAt = oldest;
    } catch {
      // олдохгүй бол 1 жилийн цонхны хамгийн эртнийх хэвээр (таамаглаж нөхөхгүй)
    }
  });
  onProgress({ processed: ids.length, total: ids.length, found: out.length });
  return out;
}

/** Gmail list нь шинээс хуучин руу эрэмбэлдэг: id-уудыг дуустал гүйлгээд хамгийн сүүлийнхийг авна. */
async function oldestReceiptDate(gmail: gmail_v1.Gmail, def: ServiceDef): Promise<string | null> {
  const subj = def.receiptSubjects.map((s) => (s.includes(" ") ? `"${s}"` : s)).join(" OR ");
  const q = `from:(${def.domains.join(" OR ")}) subject:(${subj} OR receipt OR invoice)`;
  const ids = await listMessageIds(gmail, q, 2000);
  if (!ids.length) return null;
  const m = await getMeta(gmail, ids[ids.length - 1]);
  return m.date.slice(0, 10);
}

const PAID_WORDS = /\b(paid|charged|billed|payment|renew(ed|al)?|receipt|invoice|total)\b|төлөгд|төлбөр|баримт/i;
const PROMO_WORDS = /\b(\d+%?\s?off|save|discount|deal|offer|sale|coupon)\b|хямдрал|урамшуулал/i;

/** Баримт: гарчиг загварт таарсан, эсвэл дүн + төлбөрийн үгтэй ба зар биш */
function isReceipt(m: MsgMeta, def: ServiceDef): boolean {
  const text = `${m.subject} ${m.snippet}`;
  if (PROMO_WORDS.test(m.subject)) return false;
  return subjectMatches(m.subject, def.receiptSubjects) || (!!parseAmount(text) && PAID_WORDS.test(text));
}

export function buildSubscription(def: ServiceDef, msgs: MsgMeta[], now = new Date()): NewSubscription | null {
  const receipts = msgs.filter((m) => isReceipt(m, def)).sort((a, b) => b.date.localeCompare(a.date));
  if (!receipts.length) return null;
  const latest = receipts[0];
  const latestText = `${latest.subject} ${latest.snippet}`;

  // Дүнг хамгийн сүүлийн, дүн задарсан баримтаас авна
  const withAmount = receipts.find((m) => parseAmount(`${m.subject} ${m.snippet}`));
  const parsed = withAmount ? parseAmount(`${withAmount.subject} ${withAmount.snippet}`) : null;

  let cycle: BillingCycle | null = parseCycleHint(latestText);
  if (!cycle && receipts.length >= 2) {
    const gaps = receipts.slice(0, -1).map((m, i) => (Date.parse(m.date) - Date.parse(receipts[i + 1].date)) / 86_400_000);
    const median = gaps.sort((a, b) => a - b)[Math.floor(gaps.length / 2)];
    cycle = median > 200 ? "yearly" : "monthly";
  }
  cycle ??= "monthly";

  const senderMatched = true; // query нь services.json-ийн домэйнээр шүүсэн
  const subjectMatched = receipts.some((m) => subjectMatches(m.subject, def.receiptSubjects));
  let confidence = confidenceOf(senderMatched, subjectMatched, !!parsed);
  const next = nextPaymentDate(latest.date, cycle, now);
  // 2+ мөчлөг алгассан бол захиалга зогссон байж болзошгүй → итгэл буурна
  if (next.cyclesSkipped >= 2) confidence = lowerConfidence(confidence);

  const trial = isTrialText(latestText);
  return {
    name: def.name,
    amount: parsed?.amount ?? null,
    currency: parsed?.currency ?? null,
    billingCycle: cycle,
    nextPaymentDate: next.date,
    isTrial: trial,
    trialEndDate: null, // огноо задлаагүй бол таамаглахгүй (BR-24)
    cardLast4: receipts.map((m) => parseCardLast4(`${m.subject} ${m.snippet}`)).find(Boolean) ?? null,
    source: "gmail",
    confidence,
    status: "pending",
    sourceEmailId: latest.id,
    startedAt: receipts[receipts.length - 1].date.slice(0, 10), // доор oldestReceiptDate-ээр сайжирна
    zombieDismissed: false,
  };
}

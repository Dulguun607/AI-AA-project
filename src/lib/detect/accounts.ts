import "server-only";
import type { gmail_v1 } from "googleapis";
import { getMeta, listMessageIds, pMap } from "../google";
import { PERSONAL_MAIL_DOMAINS, prettyNameFromDomain, senderDisplayName, senderDomain } from "../domain";
import { serviceByDomain } from "../services";
import { isActiveAccount } from "./rules";
import type { NewAccount } from "../types";
import type { Progress } from "./subscriptions";

// FR-18 — бүртгэлийн баталгаажуулалтын имэйлүүд.
// DEV_SPEC §7.2-т 3 жил байсан. Намтар (FR-26) хэрэглэгчийн өнгөрсөн жилүүдийг харуулах тул 10 жил болгов.
// Gmail list нь шинээс эхэлдэг тул хязгаар (800) хэтэрвэл хамгийн эртний бүртгэлүүд л тасарна.
export const ACCOUNT_LOOKBACK = "10y";
export const ACCOUNT_QUERY =
  `("welcome to" OR "confirm your email" OR "verify your account" OR "verify your email" ` +
  `OR "баталгаажуулах" OR "бүртгэл амжилттай") newer_than:${ACCOUNT_LOOKBACK}`;

export async function scanAccounts(gmail: gmail_v1.Gmail, onProgress: Progress): Promise<NewAccount[]> {
  const ids = await listMessageIds(gmail, ACCOUNT_QUERY, 800);
  // 1-р үе: welcome имэйлүүдийн metadata, 2-р үе: домэйн бүрийн хамгийн сүүлийн имэйл (BR-16/17)
  let total = ids.length;
  let processed = 0;
  onProgress({ processed, total, found: 0 });

  const byDomain = new Map<string, { firstSeen: string; name: string | null }>();
  await pMap(ids, 10, async (id) => {
    try {
      const m = await getMeta(gmail, id);
      const d = senderDomain(m.from);
      if (!d || PERSONAL_MAIL_DOMAINS.has(d)) return;
      const cur = byDomain.get(d);
      if (!cur || m.date < cur.firstSeen) byDomain.set(d, { firstSeen: m.date, name: cur?.name ?? senderDisplayName(m.from) });
    } finally {
      processed++;
      if (processed % 10 === 0) onProgress({ processed, total, found: byDomain.size });
    }
  });

  const domains = [...byDomain.keys()];
  total += domains.length;
  onProgress({ processed, total, found: domains.length });

  const out: NewAccount[] = [];
  await pMap(domains, 10, async (domain) => {
    const info = byDomain.get(domain)!;
    let lastEmailAt = info.firstSeen;
    try {
      // last_email_at — БҮХ имэйлээр, зөвхөн welcome-оор биш (DEV_SPEC §7.3)
      const [latestId] = await listMessageIds(gmail, `from:${domain}`, 1);
      if (latestId) {
        const m = await getMeta(gmail, latestId);
        if (m.date > lastEmailAt) lastEmailAt = m.date;
      }
    } catch {
      // нэг домэйн унавал бусад нь үргэлжилнэ (TC-31)
    } finally {
      processed++;
      if (processed % 5 === 0) onProgress({ processed, total, found: domains.length });
    }
    const def = serviceByDomain(domain);
    out.push({
      domain,
      serviceName: def?.name ?? cleanName(info.name) ?? prettyNameFromDomain(domain),
      firstSeenAt: info.firstSeen.slice(0, 10),
      lastEmailAt: lastEmailAt.slice(0, 10),
      isActive: isActiveAccount(lastEmailAt),
      status: "active", // forgotten-ийг footprint дээр, төлбөрийн төлөвтэй хамт тооцно (BR-18)
      category: def?.category ?? null,
    });
  });
  onProgress({ processed: total, total, found: out.length });
  return out;
}

function cleanName(n: string | null): string | null {
  if (!n) return null;
  const c = n.replace(/\b(team|no-?reply|support|accounts?|notifications?|info)\b/gi, "").replace(/\s+/g, " ").trim();
  return c.length >= 2 && c.length <= 40 ? c : null;
}

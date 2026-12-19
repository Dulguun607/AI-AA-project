import "server-only";
import { isMock } from "./env";
import { gmailForUser, isInvalidGrant, forgetTokenStatus } from "./google";
import { scanSubscriptions } from "./detect/subscriptions";
import { scanAccounts } from "./detect/accounts";
import { mockAccounts, mockSubscriptions } from "./mock";
import { saveDetectedAccounts, saveDetectedSubscriptions } from "./save";
import { repo } from "./repo";
import { ensureBreachCache } from "./hibp";
import type { NewAccount, NewSubscription, ScanEvent, ScanStream, User } from "./types";

export const DAILY_SCAN_LIMIT = 3; // SEC-16

export async function scansToday(userId: string): Promise<number> {
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  return repo().countActionsSince(userId, "scan_start", start);
}

type Emit = (e: ScanEvent) => void;

/**
 * FR-04 + FR-18 — нэг зөвшөөрөл, нэг скан, ХОЁР гаралт. Хоёр урсгал ЗЭРЭГ явна.
 * Нэг урсгал унавал нөгөө нь үргэлжилж, хэсэгчилсэн үр дүн хадгалагдана (AC-31, TC-31).
 */
export async function runScan(user: User, emit: Emit): Promise<void> {
  const r = repo();
  await r.audit(user.id, "scan_start");
  const started = Date.now();

  let tokenBroken = false;
  const runStream = async <T>(stream: ScanStream, work: (p: (x: { processed: number; total: number; found: number }) => void) => Promise<T[]>, save: (items: T[]) => Promise<number>) => {
    let last = { processed: 0, total: 0, found: 0 };
    const progress = (x: typeof last) => {
      last = x;
      emit({ type: "progress", stream, state: "running", ...x });
    };
    emit({ type: "progress", stream, state: "running", ...last });
    try {
      const items = await work(progress);
      const saved = await save(items);
      emit({ type: "progress", stream, state: "done", found: saved, processed: last.total, total: last.total });
      return { ok: true, found: saved };
    } catch (e) {
      console.error(`[scan:${stream}]`, e);
      if (isInvalidGrant(e)) tokenBroken = true;
      emit({ type: "progress", stream, state: "error", ...last });
      return { ok: false, found: last.found };
    }
  };

  let subsWork: (p: any) => Promise<NewSubscription[]>;
  let accWork: (p: any) => Promise<NewAccount[]>;
  if (isMock()) {
    subsWork = (p) => simulate(mockSubscriptions(), 140, 2600, p);
    accWork = (p) => simulate(mockAccounts(), 900, 4200, p);
  } else {
    const gmail = gmailForUser(user);
    subsWork = (p) => scanSubscriptions(gmail, p);
    accWork = (p) => scanAccounts(gmail, p);
  }

  // HIBP кэшийг скан явах зуур халаана — footprint дэлгэц шууд нээгдэнэ
  const warm = ensureBreachCache().catch(() => undefined);
  const [subs, accounts] = await Promise.all([
    runStream("subs", subsWork, (items) => saveDetectedSubscriptions(user.id, items)),
    runStream("accounts", accWork, (items) => saveDetectedAccounts(user.id, items)),
  ]);

  await warm;
  if (tokenBroken) {
    forgetTokenStatus(user.id);
    emit({ type: "fatal", code: "token", message: "Холболт хүчингүй болсон. Дата хэвээр байна." });
  }
  await r.audit(user.id, "scan_end", { ms: Date.now() - started, subs: subs.found, accounts: accounts.found, partial: !subs.ok || !accounts.ok });
  emit({ type: "done", subs: subs.found, accounts: accounts.found, partial: !subs.ok || !accounts.ok });
}

/** Mock: тоо аажмаар өснө — скан дэлгэцийн анимацийг backend-гүй шалгахад */
async function simulate<T>(items: T[], totalMsgs: number, ms: number, p: (x: { processed: number; total: number; found: number }) => void): Promise<T[]> {
  const steps = 12;
  for (let i = 1; i <= steps; i++) {
    await new Promise((res) => setTimeout(res, ms / steps));
    p({ processed: Math.round((totalMsgs * i) / steps), total: totalMsgs, found: Math.round((items.length * i) / steps) });
  }
  return items;
}

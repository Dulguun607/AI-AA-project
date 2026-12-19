// DEV_SPEC §7.3 — дүрмүүд кодын хэлбэрээр. Цэвэр функц, тест бичихэд хялбар.
import { monthsSince } from "../format";
import type { BillingCycle, Confidence, RiskLevel } from "../types";

/** BR-17 — сүүлийн 12 сард имэйл ирсэн бол идэвхтэй (таамаг) */
export function isActiveAccount(lastEmailAt: string | null, now = new Date()): boolean {
  return monthsSince(lastEmailAt, now) <= 12;
}

/** BR-18 — 24+ сар имэйлгүй, идэвхтэй төлбөргүй бол мартагдсан */
export function isForgotten(lastEmailAt: string | null, hasActivePaidSub: boolean, now = new Date()): boolean {
  return monthsSince(lastEmailAt, now) > 24 && !hasActivePaidSub;
}

/** BR-05 — илгээгч / гарчгийн загвар / дүн — хэд нь таарсан бэ */
export function confidenceOf(senderMatched: boolean, subjectMatched: boolean, amountParsed: boolean): Confidence {
  const hits = [senderMatched, subjectMatched, amountParsed].filter(Boolean).length;
  return hits === 3 ? "high" : hits === 2 ? "medium" : "low";
}

export function lowerConfidence(c: Confidence): Confidence {
  return c === "high" ? "medium" : "low";
}

/** BR-19 — эрсдэлийн зэрэг */
export function riskLevel(breached: boolean, accountActive: boolean, hasActivePaidSub: boolean): RiskLevel {
  if (breached && accountActive && hasActivePaidSub) return "red";
  if (breached) return "yellow";
  return "white";
}

export function addCycle(isoDate: string, cycle: BillingCycle): string {
  const d = new Date(`${isoDate.slice(0, 10)}T00:00:00Z`);
  const day = d.getUTCDate();
  if (cycle === "yearly") d.setUTCFullYear(d.getUTCFullYear() + 1);
  else d.setUTCMonth(d.getUTCMonth() + 1);
  // 01/31 + 1 сар → 02/28 (сарын төгсгөлд наана)
  if (d.getUTCDate() !== day) d.setUTCDate(0);
  return d.toISOString().slice(0, 10);
}

/** BR-03 — дараагийн төлбөр: сүүлийн баримт + мөчлөг, өнөөдрөөс хойш болтол урагшлуулна */
export function nextPaymentDate(lastReceiptDate: string, cycle: BillingCycle, now = new Date()): { date: string; cyclesSkipped: number } {
  const today = now.toISOString().slice(0, 10);
  let date = addCycle(lastReceiptDate, cycle);
  let cyclesSkipped = 0;
  while (date < today && cyclesSkipped < 36) {
    date = addCycle(date, cycle);
    cyclesSkipped++;
  }
  return { date, cyclesSkipped };
}

// Баримтын гарчиг + snippet-ээс дүн, валют, мөчлөг, картын сүүлийн 4 орон гаргах.
// Имэйлийн бүтэн агуулгыг хэзээ ч хадгалахгүй (BR-13) — зөвхөн metadata + Gmail snippet.
import type { BillingCycle, Currency } from "../types";

export interface ParsedAmount {
  amount: number;
  currency: Currency;
}

function num(s: string): number {
  // "1,234.56" эсвэл "24 900" эсвэл "9.900"
  const clean = s.replace(/\s/g, "");
  if (/^\d{1,3}(\.\d{3})+$/.test(clean)) return Number(clean.replace(/\./g, ""));
  return Number(clean.replace(/,/g, ""));
}

export function parseAmount(text: string): ParsedAmount | null {
  const t = text.replace(/ /g, " ");
  const usd =
    t.match(/(?:US\$|USD\s?|\$)\s?(\d{1,3}(?:,\d{3})*(?:\.\d{1,2})?|\d+(?:\.\d{1,2})?)/i) ??
    t.match(/(\d+(?:\.\d{1,2})?)\s?USD/i);
  if (usd) {
    const v = num(usd[1]);
    if (v > 0 && v < 100000) return { amount: v, currency: "USD" };
  }
  const mnt =
    t.match(/(\d{1,3}(?:[,\s.]\d{3})+|\d{3,})\s?(?:₮|MNT|төг)/i) ??
    t.match(/(?:₮|MNT)\s?(\d{1,3}(?:[,\s.]\d{3})+|\d{3,})/i);
  if (mnt) {
    const v = num(mnt[1]);
    if (v > 0) return { amount: v, currency: "MNT" };
  }
  return null;
}

export function parseCycleHint(text: string): BillingCycle | null {
  if (/\b(annual|yearly|per year|\/\s?yr|\/\s?year)\b|жилийн|жилд/i.test(text)) return "yearly";
  if (/\b(monthly|per month|\/\s?mo|\/\s?month)\b|сарын|сард/i.test(text)) return "monthly";
  return null;
}

/** BR-09 — зөвхөн 4 орон. Бүтэн дугаар хэзээ ч хадгалахгүй. */
export function parseCardLast4(text: string): string | null {
  const m = text.match(/(?:ending in|ending with|last four|••••|\*{2,}|x{4})\s?(\d{4})\b/i);
  return m ? m[1] : null;
}

export function isTrialText(text: string): boolean {
  return /\b(free trial|trial)\b|туршилт/i.test(text);
}

export function subjectMatches(subject: string, patterns: string[]): boolean {
  const s = subject.toLowerCase();
  return patterns.some((p) => s.includes(p.toLowerCase())) || /receipt|invoice|баримт|төлбөр/i.test(subject);
}

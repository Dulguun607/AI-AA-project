// Клиент ба сервер хоёуланд ашиглана.
const mnt = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });
const usd = new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function fmtMnt(n: number): string {
  return `${mnt.format(Math.round(n))}₮`;
}

export function fmtUsd(n: number): string {
  return `US$${usd.format(n)}`;
}

export function fmtMoney(amount: number, currency: "MNT" | "USD" | null): string {
  return currency === "USD" ? fmtUsd(amount) : fmtMnt(amount);
}

/** 2027-01-05 → 01/05 */
export function fmtMonthDay(iso: string | null): string {
  if (!iso) return "—";
  const [, m, d] = iso.slice(0, 10).split("-");
  return `${m}/${d}`;
}

/** 2022-03-14 → 2022/03 */
export function fmtYearMonth(iso: string | null): string {
  if (!iso) return "—";
  const [y, m] = iso.slice(0, 10).split("-");
  return `${y}/${m}`;
}

/** 2026-12-20 → 2026/12/20 */
export function fmtDate(iso: string | null): string {
  if (!iso) return "—";
  return iso.slice(0, 10).replaceAll("-", "/");
}

export function monthsSince(iso: string | null, now = new Date()): number {
  if (!iso) return Infinity;
  const d = new Date(iso);
  return (now.getFullYear() - d.getFullYear()) * 12 + (now.getMonth() - d.getMonth()) - (now.getDate() < d.getDate() ? 1 : 0);
}

export function cycleLabel(c: "monthly" | "yearly" | null): string {
  return c === "yearly" ? "жил" : "сар";
}

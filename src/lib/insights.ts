// Клиент талын дүгнэлтүүд: зардлын түүх, ангиллын задаргаа, хэмнэх боломж, төлбөрийн хуанли.
// Бүгд одоогийн үнээр тооцсон ойролцоо утга — бодит гүйлгээний түүх биш.
import { categoryOf } from "./categories";
import type { FamilyResponse, SubscriptionItem, SubscriptionsResponse } from "./types";

export const monthlyOf = (i: Pick<SubscriptionItem, "amountMnt" | "billingCycle">) =>
  i.amountMnt == null ? 0 : i.billingCycle === "yearly" ? i.amountMnt / 12 : i.amountMnt;

const active = (items: SubscriptionItem[]) => items.filter((i) => i.status === "active" && i.amountMnt != null);

const MONTHS = ["1-р сар", "2-р сар", "3-р сар", "4-р сар", "5-р сар", "6-р сар", "7-р сар", "8-р сар", "9-р сар", "10-р сар", "11-р сар", "12-р сар"];
export const monthName = (m: number) => MONTHS[m];

/**
 * Сүүлийн N сарын сарын зардлын тойм: тухайн сарын эцэст эхэлсэн байсан идэвхтэй захиалгууд (одоогийн үнээр).
 * Эхэлсэн огноо тодорхойгүй захиалгыг бүх сард тооцно.
 */
export function spendHistory(items: SubscriptionItem[], months = 12, now = new Date()) {
  const list = active(items);
  const out: { key: string; label: string; total: number; byCat: Record<string, number> }[] = [];
  for (let k = months - 1; k >= 0; k--) {
    const d = new Date(now.getFullYear(), now.getMonth() - k, 1);
    const end = new Date(d.getFullYear(), d.getMonth() + 1, 0);
    const endIso = `${end.getFullYear()}-${String(end.getMonth() + 1).padStart(2, "0")}-${String(end.getDate()).padStart(2, "0")}`;
    const byCat: Record<string, number> = {};
    let total = 0;
    for (const i of list) {
      if (i.startedAt && i.startedAt > endIso) continue;
      const m = monthlyOf(i);
      total += m;
      const c = i.category ?? "other";
      byCat[c] = (byCat[c] ?? 0) + m;
    }
    out.push({ key: `${d.getFullYear()}-${d.getMonth()}`, label: `${d.getMonth() + 1}`, total: Math.round(total), byCat });
  }
  return out;
}

export function categoryBreakdown(items: SubscriptionItem[]) {
  const map = new Map<string, { key: string; label: string; color: string; monthly: number; names: string[] }>();
  for (const i of active(items)) {
    const key = i.category ?? "other";
    const c = categoryOf(i.category);
    const e = map.get(key) ?? { key, label: c.label, color: c.color, monthly: 0, names: [] };
    e.monthly += monthlyOf(i);
    e.names.push(i.name);
    map.set(key, e);
  }
  const rows = [...map.values()].sort((a, b) => b.monthly - a.monthly);
  const total = rows.reduce((t, r) => t + r.monthly, 0);
  return rows.map((r) => ({ ...r, monthly: Math.round(r.monthly), share: total ? r.monthly / total : 0 }));
}

export interface Saving { key: string; title: string; detail: string; yearlyMnt: number; href: string; external?: boolean }

// Ижил зорилготой үйлчилгээ давхардаж болох ангиллууд
const OVERLAP: Record<string, string> = { cloud: "Үүлэн хадгалалт", music: "Хөгжим", streaming: "Кино, видео", ai: "AI хэрэгсэл" };

export function savings(money: SubscriptionsResponse, family: FamilyResponse | null): Saving[] {
  const out: Saving[] = [];
  for (const z of money.zombies) {
    const monthly = z.amountMnt == null ? 0 : z.billingCycle === "yearly" ? z.amountMnt / 12 : z.amountMnt;
    out.push({ key: `zombie:${z.id}`, title: `${z.name}-ийг цуцлах`, detail: `${z.monthsQuiet} сар ашиглаагүй бололтой`, yearlyMnt: Math.round(monthly * 12), href: z.cancelUrl, external: true });
  }
  const zombieNames = new Set(money.zombies.map((z) => z.name));
  const byCat = new Map<string, SubscriptionItem[]>();
  for (const i of active(money.items)) if (i.category && OVERLAP[i.category] && !zombieNames.has(i.name)) byCat.set(i.category, [...(byCat.get(i.category) ?? []), i]);
  for (const [cat, list] of byCat) {
    if (list.length < 2) continue;
    const cheapest = [...list].sort((a, b) => monthlyOf(a) - monthlyOf(b))[0];
    out.push({
      key: `overlap:${cat}`, title: `${OVERLAP[cat]}: ${list.length} үйлчилгээ`,
      detail: `${list.map((i) => i.name).join(", ")} — нэгийг нь үлдээвэл`, yearlyMnt: Math.round(monthlyOf(cheapest) * 12), href: "/money#subs",
    });
  }
  if (family && family.totalSavingMnt > 0)
    out.push({ key: "family", title: "Гэр бүлийн багц руу шилжих", detail: `${family.items.length} үйлчилгээг гэр бүлээрээ давхар төлж байна`, yearlyMnt: family.totalSavingMnt * 12, href: "/family" });
  return out.sort((a, b) => b.yearlyMnt - a.yearlyMnt);
}

/** Сонгосон сарын өдөр бүрийн төлбөр. Сар бүрийн захиалгыг дараагийн төлбөрийн өдрөөр нь давтана. */
export function paymentCalendar(items: SubscriptionItem[], year: number, month: number) {
  const days = new Date(year, month + 1, 0).getDate();
  const byDay = new Map<number, { name: string; amountMnt: number }[]>();
  for (const i of active(items)) {
    if (!i.nextPaymentDate) continue;
    const [ny, nm, nd] = i.nextPaymentDate.split("-").map(Number);
    let day: number | null = null;
    if (i.billingCycle === "yearly") {
      if (ny === year && nm - 1 === month) day = nd;
    } else {
      // Дараагийн төлбөрөөс өмнөх сард харуулахгүй (тэр үед мэдэгдэхгүй)
      const target = year * 12 + month;
      const next = ny * 12 + (nm - 1);
      if (target >= next) day = Math.min(nd, days);
    }
    if (day == null) continue;
    byDay.set(day, [...(byDay.get(day) ?? []), { name: i.name, amountMnt: i.amountMnt! }]);
  }
  const firstWeekday = (new Date(year, month, 1).getDay() + 6) % 7; // Даваа = 0
  const total = [...byDay.values()].flat().reduce((t, p) => t + p.amountMnt, 0);
  return { days, firstWeekday, byDay, total: Math.round(total) };
}

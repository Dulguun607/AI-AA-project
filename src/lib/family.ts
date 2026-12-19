import "server-only";
import { repo } from "./repo";
import { householdOf } from "./household";
import { monthlyMnt, serviceByName, toMnt } from "./services";
import type { FamilyItem, FamilyMoney, FamilyResponse, Subscription, User } from "./types";

const norm = (n: string) => n.trim().toLowerCase();
const money = (s: Subscription): FamilyMoney => ({
  amount: s.amount, currency: s.currency, billingCycle: s.billingCycle,
  monthlyMnt: Math.round(monthlyMnt(s.amount, s.currency, s.billingCycle)),
});

/**
 * FR-29 — гэр бүлийн давхардал (олон гишүүн).
 * BR-29: зөвхөн ТАНЫ төлдөг, өөр гишүүн бас төлдөг үйлчилгээний нэр ба дүн.
 * Гишүүдийн бусад захиалга, бүртгэл, эрсдэл, огноо, карт, итгэлийн түвшин хэзээ ч гарахгүй.
 * Хоёр өөр гишүүний хоорондох давхцал (та төлдөггүй) танд харагдахгүй.
 */
export async function familyView(user: User): Promise<FamilyResponse> {
  const hh = await householdOf(user);
  if (!hh) return { memberCount: 0, totalSavingMnt: 0, items: [] };
  const r = repo();

  const others = await Promise.all(
    hh.members.filter((m) => m.userId !== user.id).map(async (m) => {
      const [u, subs] = await Promise.all([r.getUser(m.userId), r.listSubscriptions(m.userId)]);
      const active = new Map(subs.filter((s) => s.status === "active" && s.amount != null).map((s) => [norm(s.name), s]));
      return { email: u?.email ?? "гишүүн", active };
    }),
  );
  const mine = await r.listSubscriptions(user.id);

  const items: FamilyItem[] = [];
  for (const a of mine) {
    if (a.status !== "active" || a.amount == null) continue;
    const also = others.filter((o) => o.active.has(norm(a.name)));
    if (!also.length) continue;
    const item: FamilyItem = {
      name: a.name,
      payers: [
        { label: "Та", isMe: true, money: money(a) },
        ...also.map((o) => ({ label: o.email, isMe: false, money: money(o.active.get(norm(a.name))!) })),
      ],
    };
    const fam = serviceByName(a.name)?.familyPrice;
    if (fam) {
      const amounts = item.payers.map((p) => p.money.monthlyMnt);
      const sum = amounts.reduce((t, x) => t + x, 0);
      const plans = Math.ceil(item.payers.length / (fam.maxMembers ?? 6));
      // amount байхгүй = нэг дансаа хуваалцах → хамгийн өндөр төлбөр(үүд) л үлдэнэ
      const unit = fam.amount != null ? Math.round(toMnt(fam.amount, fam.currency ?? "MNT")!) : Math.max(...amounts);
      const saving = sum - unit * plans;
      item.familyLabel = fam.label;
      if (fam.amount != null) item.familyPriceMnt = unit;
      if (plans > 1) item.plans = plans;
      if (saving > 0) item.savingMnt = Math.round(saving / 100) * 100; // "~" — тоймлосон
    }
    items.push(item);
  }
  items.sort((x, y) => (y.savingMnt ?? 0) - (x.savingMnt ?? 0) || y.payers.length - x.payers.length);
  return {
    memberCount: hh.members.length,
    totalSavingMnt: items.reduce((t, i) => t + (i.savingMnt ?? 0), 0),
    items,
  };
}

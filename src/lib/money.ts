import "server-only";
import { repo } from "./repo";
import { RATE, serviceByDomain, serviceByName, toMnt } from "./services";
import { monthsSince } from "./format";
import type { Account, Subscription, SubscriptionItem, SubscriptionsResponse, ZombieItem } from "./types";

export function toItem(s: Subscription): SubscriptionItem {
  const def = serviceByName(s.name);
  return {
    id: s.id,
    name: s.name,
    amount: s.amount,
    currency: s.currency,
    amountMnt: toMnt(s.amount, s.currency),
    billingCycle: s.billingCycle,
    nextPaymentDate: s.nextPaymentDate,
    status: s.status,
    confidence: s.confidence,
    isTrial: s.isTrial,
    source: s.source,
    cancelUrl: def?.cancelUrl ?? null,
    startedAt: s.startedAt,
    category: def?.category ?? null,
  };
}

/** FR-09, FR-10. Нийт дүнд ЗӨВХӨН active орно — pending/cancelled/dismissed орохгүй (TC-08, TC-17). */
export async function subscriptionsView(userId: string): Promise<SubscriptionsResponse> {
  const [subs, accounts] = await Promise.all([repo().listSubscriptions(userId), repo().listAccounts(userId)]);
  let monthly = 0;
  let usdMonthly = 0;
  let activeCount = 0;
  for (const s of subs) {
    if (s.status !== "active" || s.amount == null) continue;
    activeCount++;
    const perMonth = s.billingCycle === "yearly" ? s.amount / 12 : s.amount;
    monthly += toMnt(perMonth, s.currency)!;
    if (s.currency === "USD") usdMonthly += perMonth;
  }
  const items = subs
    .filter((s) => s.status !== "dismissed")
    .map(toItem)
    .sort((a, b) => (a.nextPaymentDate ?? "9999").localeCompare(b.nextPaymentDate ?? "9999") || a.name.localeCompare(b.name));
  return {
    monthlyTotal: Math.round(monthly),
    yearlyTotal: Math.round(monthly * 12),
    usdMonthly: Math.round(usdMonthly * 100) / 100,
    activeCount,
    rate: { usdMnt: RATE.USD_MNT, asOf: RATE.asOf },
    items,
    zombies: findZombies(subs, accounts),
  };
}

/**
 * BR-30 — зомби захиалга: идэвхтэй төлбөр + тухайн үйлчилгээнээс 6+ сар нэг ч имэйл ирээгүй.
 * Мөнгө (subscriptions) ба ул мөр (accounts) хоёр нийлж байж л гардаг цорын ганц дохио.
 */
export function findZombies(subs: Subscription[], accounts: Account[], now = new Date()): ZombieItem[] {
  const out: ZombieItem[] = [];
  for (const s of subs) {
    if (s.status !== "active" || s.zombieDismissed) continue;
    const def = serviceByName(s.name);
    if (!def) continue; // гараар нэмсэн, домэйн мэдэгдэхгүй — дохио гаргахгүй
    const lastEmail = accounts
      .filter((a) => serviceByDomain(a.domain)?.name === def.name && a.lastEmailAt)
      .map((a) => a.lastEmailAt!)
      .sort()
      .pop();
    if (!lastEmail) continue; // бүртгэл олдоогүй бол таамаглахгүй
    const quiet = monthsSince(lastEmail, now);
    if (quiet < 6) continue;
    out.push({
      id: s.id, name: s.name, amount: s.amount, currency: s.currency, amountMnt: toMnt(s.amount, s.currency),
      billingCycle: s.billingCycle, monthsQuiet: quiet, cancelUrl: def.cancelUrl ?? `https://${def.domains[0]}`,
    });
  }
  return out.sort((a, b) => (b.amountMnt ?? 0) - (a.amountMnt ?? 0));
}

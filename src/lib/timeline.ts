import "server-only";
import { repo } from "./repo";
import { isForgotten } from "./detect/rules";
import { monthsSince } from "./format";
import { monthlyMnt, serviceByDomain } from "./services";
import type { TimelineResponse, TimelineYear } from "./types";

/**
 * FR-26 цахим намтар, FR-27 нийт төлсөн дүнгийн ТААМАГ (BR-27).
 * нийт = Σ (сарын дүн × started_at-аас хойших сар). Үнийн өсөлтийг тооцдоггүй — бодит дүн бага байж болзошгүй.
 * started_at эсвэл дүн байхгүй мөрийг алгасна, таамаглаж нөхөхгүй.
 */
export async function timelineView(userId: string, now = new Date()): Promise<TimelineResponse> {
  const r = repo();
  const [accounts, subs] = await Promise.all([r.listAccounts(userId), r.listSubscriptions(userId)]);
  const visible = accounts.filter((a) => a.status !== "dismissed" && a.firstSeenAt);

  const paid = subs.filter((s) => s.status === "active" || s.status === "cancelled");
  const included = paid.filter((s) => s.startedAt && s.amount != null);
  const excludedCount = paid.length - included.length;
  const pendingCount = subs.filter((s) => s.status === "pending").length;
  const activeSubNames = new Set(subs.filter((s) => s.status === "active").map((s) => s.name));

  const estTotal = included.reduce(
    (sum, s) => sum + monthlyMnt(s.amount, s.currency, s.billingCycle) * Math.max(monthsSince(s.startedAt, now), 1),
    0,
  );

  const byYear = new Map<number, typeof visible>();
  for (const a of [...visible].sort((x, y) => x.firstSeenAt!.localeCompare(y.firstSeenAt!))) {
    const y = Number(a.firstSeenAt!.slice(0, 4));
    byYear.set(y, [...(byYear.get(y) ?? []), a]);
  }
  const firstSub = [...included].sort((a, b) => a.startedAt!.localeCompare(b.startedAt!))[0];
  const firstSubYear = firstSub ? Number(firstSub.startedAt!.slice(0, 4)) : null;

  const years: TimelineYear[] = [...byYear.entries()]
    .sort(([a], [b]) => a - b)
    .map(([year, list]) => ({
      year,
      count: list.length,
      names: list.map((a) => a.serviceName ?? a.domain),
      abandoned: list.filter((a) => {
        const def = serviceByDomain(a.domain);
        return isForgotten(a.lastEmailAt, !!def && activeSubNames.has(def.name), now);
      }).length,
      monthlySpendMnt: Math.round(
        included.filter((s) => Number(s.startedAt!.slice(0, 4)) <= year).reduce((t, s) => t + monthlyMnt(s.amount, s.currency, s.billingCycle), 0),
      ),
      firstSubscription:
        firstSub && firstSubYear === year ? { name: firstSub.name, monthlyMnt: Math.round(monthlyMnt(firstSub.amount, firstSub.currency, firstSub.billingCycle)) } : null,
      isPeak: false,
    }));
  const peak = years.reduce<TimelineYear | null>((m, y) => (!m || y.count > m.count ? y : m), null);
  if (peak && years.length >= 2) peak.isPeak = true;

  const earliest = visible.length ? [...visible].sort((a, b) => a.firstSeenAt!.localeCompare(b.firstSeenAt!))[0] : null;

  return {
    firstYear: years[0]?.year ?? null,
    totalAccounts: visible.length,
    earliest: earliest ? { name: earliest.serviceName ?? earliest.domain, date: earliest.firstSeenAt! } : null,
    estTotalMnt: included.length ? Math.round(estTotal / 10_000) * 10_000 : null, // ойролцоо утга — 10,000₮-өөр тоймлоно
    includedCount: included.length,
    excludedCount,
    pendingCount,
    years,
  };
}

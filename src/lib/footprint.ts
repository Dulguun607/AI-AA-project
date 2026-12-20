import "server-only";
import { repo } from "./repo";
import { dataClassesMn, ensureBreachCache } from "./hibp";
import { isActiveAccount, isForgotten, riskLevel } from "./detect/rules";
import { serviceByDomain, toMnt } from "./services";
import type { FootprintResponse, RiskItem } from "./types";

/** FR-19, FR-20, FR-21, FR-22 */
export async function footprintView(userId: string): Promise<FootprintResponse> {
  const r = repo();
  const [cache, accounts, subs] = await Promise.all([ensureBreachCache(), r.listAccounts(userId), r.listSubscriptions(userId)]);
  const visible = accounts.filter((a) => a.status !== "dismissed");
  const breaches = cache.ok ? await r.breachesForDomains(visible.map((a) => a.domain)) : [];
  const latestBreach = new Map<string, (typeof breaches)[number]>();
  for (const b of breaches) {
    const d = b.domain!.toLowerCase();
    if (!latestBreach.has(d)) latestBreach.set(d, b); // breach_date DESC эрэмбэтэй ирнэ
  }

  const risks: RiskItem[] = [];
  const forgotten: FootprintResponse["forgotten"] = [];
  let active = 0;

  for (const a of visible) {
    const def = serviceByDomain(a.domain);
    const sub = def ? subs.find((s) => s.name === def.name && s.status === "active") : undefined;
    const hasActiveSub = !!sub;
    const isActive = isActiveAccount(a.lastEmailAt); // өнөөдрийн огноогоор дахин тооцно
    if (isActive) active++;

    const breach = latestBreach.get(a.domain.toLowerCase());
    // BR-25 — үйлдэл нэрлэж чадахгүй бол мөрийг цагаан болгоно. Домэйн байгаа тул URL үргэлж бий.
    const actionUrl = def?.accountUrl ?? `https://${a.domain}`;
    const level = riskLevel(!!breach, isActive, hasActiveSub);

    risks.push({
      id: a.id,
      serviceName: a.serviceName ?? a.domain,
      domain: a.domain,
      riskLevel: level,
      breachName: breach?.title ?? breach?.id ?? null,
      breachDate: breach?.breachDate ?? null,
      dataClasses: breach ? dataClassesMn(breach.dataClasses) : [],
      isActive,
      hasActiveSub,
      subAmount: sub?.amount ?? null,
      subCurrency: sub?.currency ?? null,
      subAmountMnt: sub ? toMnt(sub.amount, sub.currency) : null,
      subCycle: sub?.billingCycle ?? null,
      lastEmailAt: a.lastEmailAt,
      firstSeenAt: a.firstSeenAt,
      actionUrl,
    });

    if (isForgotten(a.lastEmailAt, hasActiveSub)) {
      forgotten.push({ id: a.id, serviceName: a.serviceName ?? a.domain, domain: a.domain, lastEmailAt: a.lastEmailAt, deleteUrl: actionUrl });
    }

    // Тооцоолсон зэрэглэлийг сан руу буцааж бичнэ (accounts.risk_level, subscription_id)
    if (a.riskLevel !== level || a.subscriptionId !== (sub?.id ?? null) || a.status !== (isForgotten(a.lastEmailAt, hasActiveSub) ? "forgotten" : "active")) {
      await r.updateAccount(userId, a.id, {
        riskLevel: level,
        subscriptionId: sub?.id ?? null,
        status: isForgotten(a.lastEmailAt, hasActiveSub) ? "forgotten" : "active",
      });
    }
  }

  const order = { red: 0, yellow: 1, white: 2 } as const;
  risks.sort((x, y) => order[x.riskLevel] - order[y.riskLevel] || (y.breachDate ?? "").localeCompare(x.breachDate ?? "") || x.serviceName.localeCompare(y.serviceName));
  forgotten.sort((x, y) => (x.lastEmailAt ?? "").localeCompare(y.lastEmailAt ?? ""));

  return {
    total: visible.length,
    active,
    inactive: visible.length - active, // TC-21: идэвхтэй + идэвхгүй = нийт
    breachCatalog: cache.ok ? "ok" : "unavailable",
    breachCachedAt: cache.cachedAt?.toISOString() ?? null,
    risks,
    forgotten,
  };
}

import "server-only";
import { repo } from "./repo";
import { footprintView } from "./footprint";
import { subscriptionsView } from "./money";
import { serviceByDomain, serviceByName } from "./services";
import type { LegacyResponse, User } from "./types";

// Баримтад орж ирэх ёсгүй үгтэй URL-ийг (жишээ нь ".../change-password") домэйнээр солино — TC-39
const SENSITIVE = /token|password|hash|last4/i;
const safeUrl = (url: string | undefined, domain: string) => (url && !SENSITIVE.test(url) ? url : `https://${domain}`);

/**
 * FR-28 — цахим хөрөнгийн бүртгэл. Одоо байгаа датаг хүний нүдэнд зориулж дахин байрлуулна.
 * BR-28: refresh_token, нууц үг, хэш, card_last4 — аль нь ч энд ОРОХГҮЙ. Талбар бүрийг гараар сонгож бүтээнэ.
 */
export async function legacyView(user: User): Promise<LegacyResponse> {
  const [money, fp, accounts] = await Promise.all([subscriptionsView(user.id), footprintView(user.id), repo().listAccounts(user.id)]);
  const forgottenIds = new Set(fp.forgotten.map((f) => f.id));

  return {
    owner: user.email,
    generatedAt: new Date().toISOString(),
    rate: money.rate,
    monthlyTotal: money.monthlyTotal,
    yearlyTotal: money.yearlyTotal,
    subscriptions: money.items
      .filter((i) => i.status === "active")
      .map((i) => {
        const def = serviceByName(i.name);
        return {
          name: i.name, amount: i.amount, currency: i.currency, amountMnt: i.amountMnt, billingCycle: i.billingCycle,
          nextPaymentDate: i.nextPaymentDate, cancelUrl: def ? safeUrl(def.cancelUrl, def.domains[0]) : null,
        };
      }),
    accounts: accounts
      .filter((a) => a.status !== "dismissed")
      .sort((a, b) => (a.firstSeenAt ?? "9999").localeCompare(b.firstSeenAt ?? "9999"))
      .map((a) => {
        const r = fp.risks.find((x) => x.id === a.id);
        return {
          name: a.serviceName ?? a.domain, domain: a.domain, firstSeenAt: a.firstSeenAt, lastEmailAt: a.lastEmailAt,
          isActive: r?.isActive ?? a.isActive, forgotten: forgottenIds.has(a.id),
          deleteUrl: safeUrl(serviceByDomain(a.domain)?.accountUrl, a.domain),
        };
      }),
    breachedCount: fp.risks.filter((x) => x.riskLevel !== "white").length,
    breachedWithPayment: fp.risks.filter((x) => x.riskLevel === "red").length,
  };
}

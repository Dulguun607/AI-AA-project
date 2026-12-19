import "server-only";
import { repo } from "./repo";
import type { NewAccount, NewSubscription } from "./types";

/** BR-10 — давхардал үүсгэхгүй. Хэрэглэгч хассан/цуцалсныг дахин сэргээхгүй. */
export async function saveDetectedSubscriptions(userId: string, detected: NewSubscription[]): Promise<number> {
  const r = repo();
  const existing = await r.listSubscriptions(userId);
  let saved = 0;
  for (const d of detected) {
    const same = existing.filter((e) => e.name.toLowerCase() === d.name.toLowerCase());
    if (same.some((e) => e.status === "dismissed" || e.status === "cancelled")) continue;
    const live = same.find((e) => e.status === "active" || e.status === "pending");
    if (live) {
      // updateLastSeen — хэрэглэгчийн баталсан төлөвийг хадгална, гараар нэмснийг дарахгүй
      if (live.source === "gmail") {
        await r.updateSubscription(userId, live.id, {
          amount: d.amount ?? live.amount,
          currency: d.currency ?? live.currency,
          billingCycle: d.billingCycle,
          nextPaymentDate: d.nextPaymentDate,
          isTrial: d.isTrial,
          cardLast4: d.cardLast4 ?? live.cardLast4,
          confidence: d.confidence,
          sourceEmailId: d.sourceEmailId,
          // started_at — хамгийн эртнийг нь хадгална (дахин скан нь 1 жилийн цонхтой)
          startedAt: d.startedAt && (!live.startedAt || d.startedAt < live.startedAt) ? d.startedAt : live.startedAt,
        });
      }
    } else {
      await r.insertSubscription(userId, d);
    }
    saved++;
  }
  return saved;
}

export async function saveDetectedAccounts(userId: string, detected: NewAccount[]): Promise<number> {
  const r = repo();
  for (const a of detected) await r.upsertAccount(userId, a);
  return detected.length;
}

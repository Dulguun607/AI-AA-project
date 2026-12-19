import { requireUser, jsonError, HttpError } from "@/lib/session";
import { subscriptionsView, toItem } from "@/lib/money";
import { repo } from "@/lib/repo";

export const dynamic = "force-dynamic";

// FR-09, FR-10
export async function GET() {
  try {
    const user = await requireUser();
    return Response.json(await subscriptionsView(user.id));
  } catch (e) {
    return jsonError(e);
  }
}

// FR-08 — гараар нэмэх
export async function POST(req: Request) {
  try {
    const user = await requireUser();
    const b = await req.json().catch(() => ({}));
    const name = String(b.name ?? "").trim().slice(0, 80);
    const amount = Number(b.amount);
    const currency = b.currency === "USD" ? "USD" : b.currency === "MNT" ? "MNT" : null;
    const billingCycle = b.billingCycle === "yearly" ? "yearly" : b.billingCycle === "monthly" ? "monthly" : null;
    const next = typeof b.nextPaymentDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(b.nextPaymentDate) ? b.nextPaymentDate : null;
    if (!name || !Number.isFinite(amount) || amount <= 0 || !currency || !billingCycle) throw new HttpError(400, "Нэр, дүн, валют, мөчлөгийг бөглөнө үү");
    const existing = await repo().listSubscriptions(user.id);
    if (existing.some((s) => s.name.toLowerCase() === name.toLowerCase() && (s.status === "active" || s.status === "pending"))) {
      throw new HttpError(409, "Ийм нэртэй захиалга аль хэдийн бий"); // BR-10
    }
    const sub = await repo().insertSubscription(user.id, {
      name, amount, currency, billingCycle, nextPaymentDate: next, isTrial: false, trialEndDate: null,
      cardLast4: null, source: "manual", confidence: null, status: "active", sourceEmailId: null,
      startedAt: null, zombieDismissed: false, // гараар нэмсэнд эхлэх огноо мэдэгдэхгүй — намтрын тооцоонд орохгүй
    });
    return Response.json(toItem(sub), { status: 201 });
  } catch (e) {
    return jsonError(e);
  }
}

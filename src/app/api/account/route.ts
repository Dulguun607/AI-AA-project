import { requireUser, jsonError, HttpError, clearSession } from "@/lib/session";
import { repo } from "@/lib/repo";
import { isMock } from "@/lib/env";
import { revoke, forgetTokenStatus } from "@/lib/google";
import { leaveHousehold } from "@/lib/household";

export const dynamic = "force-dynamic";

// Тохиргоо: сануулгын хоног (BR-11)
export async function PATCH(req: Request) {
  try {
    const user = await requireUser();
    const b = await req.json().catch(() => ({}));
    const days = Number(b.reminderDays);
    if (!Number.isInteger(days) || days < 1 || days > 30) throw new HttpError(400, "1–30 хоног оруулна уу");
    await repo().updateUser(user.id, { reminderDays: days });
    return Response.json({ ok: true, reminderDays: days });
  } catch (e) {
    return jsonError(e);
  }
}

// FR-14 — бүх өгөгдлийг устгах. ?disconnect=1 бол зөвхөн Google холболтыг салгана (дата хэвээр).
export async function DELETE(req: Request) {
  try {
    const user = await requireUser();
    const r = repo();
    const disconnectOnly = new URL(req.url).searchParams.get("disconnect") === "1";
    if (!isMock()) await revoke(user);
    forgetTokenStatus(user.id);
    if (disconnectOnly) {
      await r.updateUser(user.id, { refreshToken: "" });
      await r.audit(user.id, "disconnect");
    } else {
      const [subs, accounts] = await Promise.all([r.listSubscriptions(user.id), r.listAccounts(user.id)]);
      // Гэр бүлээс эхлээд гарна — эзэмшигч байсан бол эзэмшил шилжиж, 1 гишүүн үлдвэл татан буугдана
      await leaveHousehold(user);
      await r.deleteUser(user.id);
      // user_id-г хадгалахгүй — зөвхөн тоо (SEC-08)
      await r.audit(null, "delete_all", { subscriptions: subs.length, accounts: accounts.length });
    }
    clearSession();
    return Response.json({ ok: true });
  } catch (e) {
    return jsonError(e);
  }
}

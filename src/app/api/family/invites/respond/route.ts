import { requireUser, jsonError, HttpError } from "@/lib/session";
import { respondInvite } from "@/lib/household";

export const dynamic = "force-dynamic";

// Батлах / татгалзах. Нэвтэрсэн Google акаунтын имэйл урилгын хаягтай таарах ёстой.
export async function POST(req: Request) {
  try {
    const user = await requireUser();
    const b = await req.json().catch(() => ({}));
    if (b.action !== "accept" && b.action !== "decline") throw new HttpError(400, "Буруу үйлдэл");
    await respondInvite(user, { token: b.token, inviteId: b.inviteId }, b.action);
    return Response.json({ ok: true });
  } catch (e) {
    return jsonError(e);
  }
}

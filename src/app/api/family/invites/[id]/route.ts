import { requireUser, jsonError } from "@/lib/session";
import { revokeInvite } from "@/lib/household";

export const dynamic = "force-dynamic";

// Илгээсэн урилгаа цуцлах
export async function DELETE(_req: Request, { params }: { params: { id: string } }) {
  try {
    const user = await requireUser();
    await revokeInvite(user, params.id);
    return Response.json({ ok: true });
  } catch (e) {
    return jsonError(e);
  }
}

import { requireUser, jsonError } from "@/lib/session";
import { removeMember } from "@/lib/household";

export const dynamic = "force-dynamic";

// Эзэмшигч гишүүнийг хасах
export async function DELETE(_req: Request, { params }: { params: { userId: string } }) {
  try {
    const user = await requireUser();
    await removeMember(user, params.userId);
    return Response.json({ ok: true });
  } catch (e) {
    return jsonError(e);
  }
}

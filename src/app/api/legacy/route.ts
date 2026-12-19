import { requireUser, jsonError } from "@/lib/session";
import { legacyView } from "@/lib/legacy";
import { repo } from "@/lib/repo";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

// FR-28. BR-28 — token, нууц үг, хэш, картын 4 орон ОРОХГҮЙ.
export async function GET() {
  try {
    const user = await requireUser();
    await repo().audit(user.id, "export", { kind: "legacy" });
    return Response.json(await legacyView(user), { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    return jsonError(e);
  }
}

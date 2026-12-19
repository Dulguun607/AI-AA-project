import { requireUser, jsonError } from "@/lib/session";
import { timelineView } from "@/lib/timeline";

export const dynamic = "force-dynamic";

// FR-26, FR-27
export async function GET() {
  try {
    const user = await requireUser();
    return Response.json(await timelineView(user.id));
  } catch (e) {
    return jsonError(e);
  }
}

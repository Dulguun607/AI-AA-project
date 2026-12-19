import { requireUser, jsonError } from "@/lib/session";
import { footprintView } from "@/lib/footprint";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

// FR-19, FR-20, FR-21, FR-22
export async function GET() {
  try {
    const user = await requireUser();
    return Response.json(await footprintView(user.id));
  } catch (e) {
    return jsonError(e);
  }
}

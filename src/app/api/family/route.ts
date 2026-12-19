import { requireUser, jsonError } from "@/lib/session";
import { familyView } from "@/lib/family";

export const dynamic = "force-dynamic";

// FR-29. BR-29 — зөвхөн давхцсан үйлчилгээний нэр ба дүн.
export async function GET() {
  try {
    const user = await requireUser();
    return Response.json(await familyView(user));
  } catch (e) {
    return jsonError(e);
  }
}

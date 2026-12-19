import { requireUser, jsonError, HttpError } from "@/lib/session";
import { toItem } from "@/lib/money";
import { repo } from "@/lib/repo";
import type { SubStatus } from "@/lib/types";

export const dynamic = "force-dynamic";

const ALLOWED: SubStatus[] = ["active", "cancelled", "dismissed"];

// FR-07 батлах/хасах, FR-13 цуцалсан гэж тэмдэглэх
export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  try {
    const user = await requireUser();
    const b = await req.json().catch(() => ({}));
    // BR-30 — "Үгүй, хэрэглэж байна": зомби мөр дахин гарахгүй
    if (b.zombieDismissed === true) {
      const updated = await repo().updateSubscription(user.id, params.id, { zombieDismissed: true });
      if (!updated) throw new HttpError(404, "Олдсонгүй");
      return Response.json(toItem(updated));
    }
    if (!ALLOWED.includes(b.status)) throw new HttpError(400, "Буруу төлөв");
    const updated = await repo().updateSubscription(user.id, params.id, { status: b.status });
    if (!updated) throw new HttpError(404, "Олдсонгүй");
    return Response.json(toItem(updated));
  } catch (e) {
    return jsonError(e);
  }
}

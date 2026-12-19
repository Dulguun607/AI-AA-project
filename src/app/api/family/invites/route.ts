import { requireUser, jsonError } from "@/lib/session";
import { createInvite } from "@/lib/household";

export const dynamic = "force-dynamic";

// Гишүүн урих: урилгын имэйл илгээнэ. Имэйл тохируулаагүй бол холбоосыг буцаана (хуулж илгээнэ).
export async function POST(req: Request) {
  try {
    const user = await requireUser();
    const b = await req.json().catch(() => ({}));
    return Response.json(await createInvite(user, b.email), { status: 201 });
  } catch (e) {
    return jsonError(e);
  }
}

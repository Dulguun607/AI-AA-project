import { requireUser, jsonError } from "@/lib/session";
import { leaveHousehold, membersView } from "@/lib/household";

export const dynamic = "force-dynamic";

// Гэр бүлийн гишүүд, илгээсэн ба ирсэн урилгууд
export async function GET() {
  try {
    const user = await requireUser();
    return Response.json(await membersView(user));
  } catch (e) {
    return jsonError(e);
  }
}

// Гэр бүлээс гарах
export async function DELETE() {
  try {
    const user = await requireUser();
    await leaveHousehold(user);
    return Response.json({ ok: true });
  } catch (e) {
    return jsonError(e);
  }
}

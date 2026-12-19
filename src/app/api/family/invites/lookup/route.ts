import { currentUser } from "@/lib/session";
import { lookupInvite } from "@/lib/household";
import { isMock } from "@/lib/env";

export const dynamic = "force-dynamic";

// Урилгын холбоос нээгдэхэд: хэнээс, хэн рүү, хүчинтэй эсэх. Нэвтрээгүй ч ажиллана.
export async function GET(req: Request) {
  const token = new URL(req.url).searchParams.get("token") ?? "";
  const [inv, user] = await Promise.all([lookupInvite(token), currentUser()]);
  return Response.json(
    { ...inv, loggedInEmail: user?.email ?? null, mock: isMock() },
    { headers: { "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" } },
  );
}

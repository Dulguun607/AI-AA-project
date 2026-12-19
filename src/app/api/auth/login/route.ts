import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { appUrl, isMock } from "@/lib/env";
import { authUrl } from "@/lib/google";
import { randomToken, sign, enc } from "@/lib/crypto";
import { repo } from "@/lib/repo";
import { setSession, safeNext } from "@/lib/session";
import { MOCK_EMAIL, MOCK_GOOGLE_ID, mockPeerSubscriptions } from "@/lib/mock";

export const dynamic = "force-dynamic";

const cookieOpts = { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax" as const, path: "/", maxAge: 600 };

// FR-01 — Google руу чиглүүлнэ. ?next=/... бол нэвтэрсний дараа тийш буцна (жишээ нь урилга батлах хуудас).
export async function GET(req: Request) {
  const url = new URL(req.url);
  const next = safeNext(url.searchParams.get("next"));

  if (isMock()) {
    // Google түлхүүргүй үед: туршилтын хэрэглэгчээр шууд нэвтэрнэ.
    // ?mockEmail= — урилга хүлээн авагчийг дуурайх (зөвхөн mock горимд)
    const r = repo();
    const mockEmail = url.searchParams.get("mockEmail")?.trim().toLowerCase();
    const email = mockEmail && /^[^\s@]+@[^\s@]+$/.test(mockEmail) ? mockEmail : MOCK_EMAIL;
    const googleId = email === MOCK_EMAIL ? MOCK_GOOGLE_ID : `mock:${email}`;
    const existed = await r.getUserByGoogleId(googleId);
    const user = await r.upsertUser({ googleId, email, name: email === MOCK_EMAIL ? "Demo" : null, refreshToken: enc("mock-refresh-token") });
    if (!existed && email !== MOCK_EMAIL) {
      // гэр бүлийн давхардлыг харуулахын тулд урилга хүлээн авагчид жишээ захиалга
      for (const s of mockPeerSubscriptions()) await r.insertSubscription(user.id, s);
    }
    await r.audit(user.id, "login", { mock: true });
    setSession(user.id);
    return NextResponse.redirect(new URL(next ?? "/scan", appUrl()));
  }

  const state = randomToken();
  cookies().set("ulmur_oauth_state", sign(state), cookieOpts);
  if (next) cookies().set("ulmur_next", sign(next), cookieOpts);
  else cookies().delete("ulmur_next");
  return NextResponse.redirect(authUrl(state));
}

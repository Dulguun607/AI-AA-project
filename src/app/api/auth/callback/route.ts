import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { google } from "googleapis";
import { appUrl } from "@/lib/env";
import { oauthClient, SCOPES, forgetTokenStatus } from "@/lib/google";
import { enc, unsign } from "@/lib/crypto";
import { repo } from "@/lib/repo";
import { setSession, safeNext } from "@/lib/session";

export const dynamic = "force-dynamic";

// FR-01, FR-02 — код солилцож refresh_token-ийг шифрлэж хадгална
export async function GET(req: Request) {
  const url = new URL(req.url);
  const home = (q: string) => NextResponse.redirect(new URL(`/?${q}`, appUrl()));

  const err = url.searchParams.get("error");
  if (err) return home(`error=${encodeURIComponent(err)}`);

  const state = url.searchParams.get("state");
  const expected = unsign(cookies().get("ulmur_oauth_state")?.value);
  cookies().delete("ulmur_oauth_state");
  if (!state || !expected || state !== expected) return home("error=state");

  const code = url.searchParams.get("code");
  if (!code) return home("error=access_denied");

  try {
    const client = oauthClient();
    const { tokens } = await client.getToken(code);
    const granted = (tokens.scope ?? "").split(" ");
    if (!granted.includes(SCOPES[3])) return home("error=access_denied"); // gmail.readonly-г сонгоогүй
    if (!tokens.refresh_token) return home("error=no_refresh_token");

    client.setCredentials(tokens);
    const { data: info } = await google.oauth2({ version: "v2", auth: client }).userinfo.get();
    if (!info.id || !info.email) return home("error=userinfo");

    const r = repo();
    const user = await r.upsertUser({ googleId: info.id, email: info.email, name: info.name ?? null, refreshToken: enc(tokens.refresh_token) });
    forgetTokenStatus(user.id);
    await r.audit(user.id, "consent", { scopes: granted });
    await r.audit(user.id, "login");
    setSession(user.id);
    const next = safeNext(unsign(cookies().get("ulmur_next")?.value));
    cookies().delete("ulmur_next");
    return NextResponse.redirect(new URL(next ?? "/scan", appUrl()));
  } catch (e) {
    console.error("[auth/callback]", e);
    return home("error=exchange");
  }
}

import "server-only";
import { google, type gmail_v1 } from "googleapis";
import { dec } from "./crypto";
import type { User } from "./types";

export const SCOPES = [
  "openid",
  "https://www.googleapis.com/auth/userinfo.email",
  "https://www.googleapis.com/auth/userinfo.profile",
  "https://www.googleapis.com/auth/gmail.readonly", // FR-02 — зөвхөн унших эрх
];

export function oauthClient() {
  return new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    process.env.GOOGLE_REDIRECT_URI || `${process.env.APP_URL || "http://localhost:3000"}/api/auth/callback`,
  );
}

export function authUrl(state: string): string {
  return oauthClient().generateAuthUrl({
    access_type: "offline",
    prompt: "consent", // refresh_token-ийг заавал буцаалгана
    scope: SCOPES,
    state,
    include_granted_scopes: true,
  });
}

export function clientForUser(user: User) {
  const c = oauthClient();
  c.setCredentials({ refresh_token: dec(user.refreshToken) });
  return c;
}

export function gmailForUser(user: User): gmail_v1.Gmail {
  return google.gmail({ version: "v1", auth: clientForUser(user) });
}

export function isInvalidGrant(e: unknown): boolean {
  const msg = String((e as any)?.response?.data?.error ?? (e as any)?.message ?? "");
  return msg.includes("invalid_grant") || (e as any)?.code === 401 || (e as any)?.status === 401;
}

// FR-03 — token хүчинтэй эсэх. Хуудас бүр дээр Google руу явахгүйн тулд 5 минут кэшлэнэ.
const g = globalThis as unknown as { __ulmurTokenCache?: Map<string, { ok: boolean; at: number }> };
const cache = (g.__ulmurTokenCache ??= new Map());

export async function tokenValid(user: User): Promise<boolean> {
  const hit = cache.get(user.id);
  if (hit && Date.now() - hit.at < 5 * 60_000) return hit.ok;
  let ok = true;
  try {
    if (!user.refreshToken) ok = false;
    else await clientForUser(user).getAccessToken();
  } catch (e) {
    ok = !isInvalidGrant(e);
  }
  cache.set(user.id, { ok, at: Date.now() });
  return ok;
}

export function forgetTokenStatus(userId: string) {
  cache.delete(userId);
}

export async function revoke(user: User) {
  try {
    if (user.refreshToken) await oauthClient().revokeToken(dec(user.refreshToken));
  } catch {
    // Хүчингүй болсон token-ийг цуцлах гэж алдаа гарч болно — устгалыг зогсоохгүй
  }
}

/** Gmail metadata — бие татахгүй (format: metadata, DEV_SPEC §7.2) */
export interface MsgMeta {
  id: string;
  from: string;
  subject: string;
  date: string; // ISO
  snippet: string;
}

export async function listMessageIds(gmail: gmail_v1.Gmail, q: string, max: number): Promise<string[]> {
  const ids: string[] = [];
  let pageToken: string | undefined;
  while (ids.length < max) {
    const { data } = await gmail.users.messages.list({ userId: "me", q, maxResults: Math.min(500, max - ids.length), pageToken });
    for (const m of data.messages ?? []) if (m.id) ids.push(m.id);
    if (!data.nextPageToken) break;
    pageToken = data.nextPageToken;
  }
  return ids;
}

export async function getMeta(gmail: gmail_v1.Gmail, id: string): Promise<MsgMeta> {
  const { data } = await gmail.users.messages.get({
    userId: "me",
    id,
    format: "metadata",
    metadataHeaders: ["From", "Subject", "Date"],
  });
  const h = (n: string) => data.payload?.headers?.find((x) => x.name?.toLowerCase() === n.toLowerCase())?.value ?? "";
  const date = data.internalDate ? new Date(Number(data.internalDate)).toISOString() : new Date(h("Date")).toISOString();
  return { id, from: h("From"), subject: h("Subject"), date, snippet: data.snippet ?? "" };
}

/** Хязгаартай зэрэгцээ ажиллуулах */
export async function pMap<T, R>(items: T[], limit: number, fn: (t: T, i: number) => Promise<R>): Promise<R[]> {
  const out: R[] = new Array(items.length);
  let next = 0;
  async function worker() {
    while (next < items.length) {
      const i = next++;
      out[i] = await fn(items[i], i);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return out;
}

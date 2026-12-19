import "server-only";
import { cookies } from "next/headers";
import { sign, unsign } from "./crypto";
import { repo } from "./repo";
import type { User } from "./types";

const COOKIE = "ulmur_session";
const MAX_AGE = 60 * 60 * 24 * 7;

export function setSession(userId: string) {
  const expires = Date.now() + MAX_AGE * 1000;
  cookies().set(COOKIE, sign(`${userId}|${expires}`), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: MAX_AGE,
  });
}

export function clearSession() {
  cookies().delete(COOKIE);
}

export function sessionUserId(): string | null {
  const v = unsign(cookies().get(COOKIE)?.value);
  if (!v) return null;
  const [id, exp] = v.split("|");
  if (!id || !exp || Number(exp) < Date.now()) return null;
  return id;
}

export async function currentUser(): Promise<User | null> {
  const id = sessionUserId();
  if (!id) return null;
  return repo().getUser(id);
}

export class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export async function requireUser(): Promise<User> {
  const u = await currentUser();
  if (!u) throw new HttpError(401, "Нэвтрээгүй байна");
  return u;
}

export function jsonError(e: unknown) {
  if (e instanceof HttpError) return Response.json({ error: e.message }, { status: e.status });
  console.error(e);
  return Response.json({ error: "Дотоод алдаа" }, { status: 500 });
}

/** Нээлттэй redirect-ээс хамгаалах: зөвхөн энэ сайтын дотоод зам */
export function safeNext(n: string | null | undefined): string | null {
  if (!n || n.length > 600) return null;
  if (!n.startsWith("/") || n.startsWith("//") || n.includes("\\")) return null;
  return n;
}

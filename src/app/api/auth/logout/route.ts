import { NextResponse } from "next/server";
import { appUrl } from "@/lib/env";
import { clearSession } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function POST() {
  clearSession();
  return NextResponse.json({ ok: true });
}

export async function GET() {
  clearSession();
  return NextResponse.redirect(new URL("/", appUrl()));
}

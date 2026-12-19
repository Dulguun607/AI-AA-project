import "server-only";

/**
 * Mock Gmail: Google түлхүүр тохируулаагүй, эсвэл UL_MUR_MOCK=1. Туршилтын хэрэглэгч + жишээ скан.
 * UI-г backend хүлээлгүй барих зорилготой (UI_MODULE_SPEC §8). Demo дээр mock гэдгийг нуухгүй (DEV_SPEC §14).
 */
export function isMock(): boolean {
  if (process.env.UL_MUR_MOCK === "1") return true;
  return !process.env.GOOGLE_CLIENT_ID || !process.env.GOOGLE_CLIENT_SECRET;
}

/** DATABASE_URL байвал Postgres, үгүй бол санах ой. Mock Gmail-тэй хамт ч Postgres ажиллана. */
export function hasDatabase(): boolean {
  return !!process.env.DATABASE_URL;
}

export function appUrl(): string {
  return process.env.APP_URL || "http://localhost:3000";
}

export function hibpUserAgent(): string {
  return process.env.HIBP_USER_AGENT || "ul-mur-team20";
}

let devKeyWarned = false;
export function encryptionKey(): Buffer {
  const raw = process.env.TOKEN_ENCRYPTION_KEY;
  if (raw) {
    const key = Buffer.from(raw.trim(), "base64");
    if (key.length !== 32) throw new Error("TOKEN_ENCRYPTION_KEY нь base64 32 байт байх ёстой (openssl rand -base64 32)");
    return key;
  }
  if (!isMock() || hasDatabase()) throw new Error("TOKEN_ENCRYPTION_KEY тохируулаагүй байна");
  if (!devKeyWarned) {
    console.warn("[ul-mur] TOKEN_ENCRYPTION_KEY байхгүй — mock горимд хөгжүүлэлтийн түлхүүр ашиглаж байна.");
    devKeyWarned = true;
  }
  return Buffer.alloc(32, 7);
}

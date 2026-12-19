import "server-only";
import { hibpUserAgent, isMock } from "./env";
import { MOCK_BREACHES } from "./mock";
import { repo } from "./repo";
import type { Breach } from "./types";

// DEV_SPEC §4.2, §7.4 — HIBP каталог, түлхүүргүй. Өдөрт 1 удаа, бүх хэрэглэгчид нэг кэш (BR-23).
const CATALOG_URL = "https://haveibeenpwned.com/api/v3/breaches";

export async function ensureBreachCache(): Promise<{ ok: boolean; cachedAt: Date | null }> {
  const r = repo();
  const cachedAt = await r.breachesCachedAt();
  if (cachedAt && Date.now() - cachedAt.getTime() < 24 * 3600_000) return { ok: true, cachedAt };
  try {
    const res = await fetch(CATALOG_URL, { headers: { "User-Agent": hibpUserAgent() }, cache: "no-store" });
    if (!res.ok) throw new Error(`HIBP ${res.status}`);
    const raw = (await res.json()) as any[];
    const list: Breach[] = raw.map((b) => ({
      id: b.Name,
      title: b.Title,
      domain: b.Domain || null,
      breachDate: b.BreachDate || null,
      addedDate: b.AddedDate ? String(b.AddedDate).slice(0, 10) : null,
      pwnCount: b.PwnCount ?? null,
      dataClasses: b.DataClasses ?? [],
    }));
    await r.replaceBreaches(list);
    return { ok: true, cachedAt: new Date() };
  } catch (e) {
    console.error("[hibp] каталог татаж чадсангүй", e);
    if (isMock() && !cachedAt) {
      await r.replaceBreaches(MOCK_BREACHES); // зөвхөн mock горимд, оффлайн хөгжүүлэлтэд
      return { ok: true, cachedAt: new Date() };
    }
    // Хуучин кэш байвал түүнийг ашиглана. Байхгүй бол таамаг гаргахгүй (BR-24).
    return { ok: !!cachedAt, cachedAt };
  }
}

const DATA_CLASS_MN: Record<string, string> = {
  "Email addresses": "имэйл",
  Passwords: "нууц үгийн хэш",
  Names: "нэр",
  Usernames: "хэрэглэгчийн нэр",
  "Phone numbers": "утасны дугаар",
  "IP addresses": "IP хаяг",
  "Physical addresses": "гэрийн хаяг",
  "Dates of birth": "төрсөн огноо",
  Genders: "хүйс",
  "Geographic locations": "байршил",
  "Credit cards": "картын мэдээлэл",
  "Partial credit card data": "картын хэсэгчилсэн мэдээлэл",
  "Payment histories": "төлбөрийн түүх",
  "Security questions and answers": "нууц асуулт, хариулт",
  "Job titles": "албан тушаал",
  Employers: "ажил олгогч",
  "Social media profiles": "сошиал хаяг",
  "Auth tokens": "нэвтрэх токен",
  "Device information": "төхөөрөмжийн мэдээлэл",
  "Website activity": "сайтын үйлдэл",
  "Spoken languages": "хэл",
  "Purchases": "худалдан авалт",
  "Private messages": "хувийн мессеж",
};

/** HIBP data class-ыг монгол руу. Танигдаагүйг "бусад N төрөл" гэж нэгтгэнэ. */
export function dataClassesMn(classes: string[]): string[] {
  const known: string[] = [];
  let other = 0;
  for (const c of classes) {
    const m = DATA_CLASS_MN[c];
    if (m) known.push(m);
    else other++;
  }
  if (other) known.push(`бусад ${other} төрөл`);
  return known;
}

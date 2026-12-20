// Сэжигтэй холбоос шалгагч — бүгд хөтөч дотор, холбоосыг нээхгүй, сервер рүү илгээхгүй.
// Дүрэмд суурилсан тул 100% баталгаа биш: «эрсдэл илрээгүй» нь «аюулгүй» гэсэн үг биш.

export type Level = "danger" | "warn" | "ok" | "info";
export interface Finding { level: Level; text: string }
export interface LinkReport { verdict: "danger" | "warn" | "ok" | "invalid"; host: string | null; findings: Finding[] }

// Брэнд → албан ёсны домэйнууд
const BRANDS: Record<string, string[]> = {
  google: ["google.com", "gmail.com", "youtube.com", "google.mn", "googleapis.com", "gstatic.com", "googleusercontent.com", "youtu.be"],
  gmail: ["gmail.com", "google.com"],
  facebook: ["facebook.com", "fb.com", "messenger.com", "facebookmail.com", "fbcdn.net"],
  instagram: ["instagram.com"],
  apple: ["apple.com", "icloud.com"],
  icloud: ["icloud.com", "apple.com"],
  microsoft: ["microsoft.com", "live.com", "outlook.com", "office.com"],
  outlook: ["outlook.com", "live.com", "microsoft.com"],
  netflix: ["netflix.com"],
  paypal: ["paypal.com"],
  amazon: ["amazon.com"],
  github: ["github.com"],
  telegram: ["telegram.org", "t.me"],
  tiktok: ["tiktok.com"],
  khanbank: ["khanbank.com"],
  golomtbank: ["golomtbank.com"],
  golomt: ["golomtbank.com"],
  tdbm: ["tdbm.mn"],
  xacbank: ["xacbank.mn"],
  statebank: ["statebank.mn"],
  unitel: ["unitel.mn"],
  mobicom: ["mobicom.mn"],
  qpay: ["qpay.mn"],
};
const SHORTENERS = ["bit.ly", "tinyurl.com", "t.co", "cutt.ly", "is.gd", "rb.gy", "shorturl.at", "goo.gl", "ow.ly", "tiny.cc", "s.id"];
const SUSPICIOUS_TLDS = ["xyz", "top", "click", "icu", "buzz", "monster", "rest", "cam", "tk", "ml", "ga", "cf", "gq", "work", "zip", "mov", "loan", "win", "bid", "cfd", "sbs", "lol"];
const BAIT_WORDS = ["login", "signin", "verify", "verification", "secure", "account", "update", "confirm", "bonus", "prize", "gift", "reward", "claim", "wallet", "unlock", "suspend"];
const SECOND_LEVEL = ["com", "co", "org", "net", "gov", "edu", "ac"];

/** Хостын «бүртгэгдэх» хэсэг: a.b.example.com → example.com, x.gov.mn → x.gov.mn */
export function registrable(host: string): string {
  const parts = host.split(".");
  if (parts.length <= 2) return host;
  const tld = parts[parts.length - 1];
  const sld = parts[parts.length - 2];
  if (tld.length === 2 && SECOND_LEVEL.includes(sld)) return parts.slice(-3).join(".");
  return parts.slice(-2).join(".");
}

// Ижил харагддаг тэмдэгтийг нэг хэлбэрт оруулах: g00gle → google, paypa1 / paypaI → paypal, rnicrosoft → microsoft
function canon(s: string): string {
  return s.replace(/rn/g, "m").replace(/vv/g, "w").replace(/[0]/g, "o").replace(/[1il|]/g, "l").replace(/3/g, "e").replace(/4/g, "a").replace(/5/g, "s").replace(/7/g, "t");
}

function brandLookalike(host: string, reg: string): { brand: string; exact: boolean } | null {
  const labels = host.split(".");
  for (const [brand, domains] of Object.entries(BRANDS)) {
    if (domains.includes(reg)) continue;
    const cb = canon(brand);
    for (const label of labels) {
      const tokens = label.split(/[-_]/).filter(Boolean);
      // 1) Яг брэндийн нэр: google.com.evil.xyz
      if (tokens.includes(brand)) return { brand, exact: true };
      // 2) Ижил харагдах тэмдэгт сольсон: netfiix, g00gle, paypa1
      if (tokens.some((t) => t !== brand && canon(t) === cb)) return { brand, exact: false };
      // 3) Зураасаар хуваасан урт брэнд: khan-bank-login → khanbank
      if (brand.length >= 6 && label.replace(/[-_]/g, "").includes(brand)) return { brand, exact: true };
    }
  }
  return null;
}

export function checkLink(input: string): LinkReport {
  const raw = input.trim();
  if (!raw) return { verdict: "invalid", host: null, findings: [] };
  const findings: Finding[] = [];
  const hasScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(raw);
  let url: URL;
  try {
    url = new URL(hasScheme ? raw : `https://${raw}`);
  } catch {
    return { verdict: "invalid", host: null, findings: [{ level: "danger", text: "Хаягийн бүтэц танигдсангүй." }] };
  }
  if (!["http:", "https:"].includes(url.protocol))
    return { verdict: "danger", host: null, findings: [{ level: "danger", text: `«${url.protocol}» төрлийн холбоос — вэб хуудас биш, бүү нээгээрэй.` }] };

  const host = url.hostname.toLowerCase().replace(/\.$/, "");
  if (!host.includes(".") && !/^\d+$/.test(host)) return { verdict: "invalid", host, findings: [{ level: "danger", text: "Домэйн нэр бүрэн биш байна." }] };
  const reg = registrable(host);
  const tld = host.split(".").pop() ?? "";

  // Хост дотор нуугдсан хаяг: https://google.com@evil.xyz
  if (url.username || /@/.test(raw.replace(/^[a-z]+:\/\//i, "").split("/")[0]))
    findings.push({ level: "danger", text: `«@» тэмдэгтэй — жинхэнэ хаяг нь «${host}». Өмнөх хэсэг нь хууран мэхлэх зорилготой.` });
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host) || host.startsWith("["))
    findings.push({ level: "danger", text: "Домэйн нэргүй, шууд IP хаяг. Албан ёсны үйлчилгээ ингэж холбоос явуулдаггүй." });
  if (host.split(".").some((p) => p.startsWith("xn--")))
    findings.push({ level: "danger", text: "Өөр цагаан толгойн үсгээр дуурайлгасан домэйн (punycode). Харахад танил ч өөр сайт." });

  const look = brandLookalike(host, reg);
  if (look) {
    const official = BRANDS[look.brand][0];
    findings.push({
      level: "danger",
      text: look.exact
        ? `«${look.brand}» гэсэн нэр агуулсан ч ${look.brand}-ийн албан ёсны домэйн биш. Жинхэнэ нь ${official}.`
        : `«${look.brand}»-тэй төстэй, үсэг сольсон домэйн. Жинхэнэ нь ${official}.`,
    });
  }
  const officialBrand = Object.entries(BRANDS).find(([, d]) => d.includes(reg));
  if (SHORTENERS.includes(reg) || SHORTENERS.includes(host))
    findings.push({ level: "warn", text: "Богиносгосон холбоос — жинхэнэ хаяг нь нуугдсан. Илгээгчийг таньдаг бол л нээгээрэй." });
  if (SUSPICIOUS_TLDS.includes(tld))
    findings.push({ level: "warn", text: `«.${tld}» төгсгөл хямд, луйварт түгээмэл ашиглагддаг.` });
  if (url.protocol === "http:")
    findings.push({ level: "warn", text: "Шифрлэлтгүй (http). Энэ хуудсанд нууц үг, картын мэдээлэл бүү оруулаарай." });
  if (host.split(".").length >= 5)
    findings.push({ level: "warn", text: "Дэд домэйн хэт олон — жинхэнэ домэйныг нуух арга байж болно." });
  const bait = BAIT_WORDS.filter((w) => (host + url.pathname).toLowerCase().includes(w));
  if (bait.length && !officialBrand)
    findings.push({ level: "warn", text: `«${bait.slice(0, 3).join(", ")}» гэх мэт өдөөх үг агуулж байна.` });
  if (raw.length > 120) findings.push({ level: "info", text: "Хэт урт холбоос — бүрэн хаягийг анхааралтай уншаарай." });
  if (!hasScheme) findings.push({ level: "info", text: "Протокол (https://) заагаагүй тул https гэж үзэв." });

  if (officialBrand && !findings.some((f) => f.level === "danger"))
    findings.unshift({ level: "ok", text: `${officialBrand[0][0].toUpperCase()}${officialBrand[0].slice(1)}-ийн албан ёсны домэйн (${reg}).` });

  const verdict = findings.some((f) => f.level === "danger") ? "danger" : findings.some((f) => f.level === "warn") ? "warn" : "ok";
  return { verdict, host, findings };
}

export const LINK_EXAMPLES = [
  "https://netfIix-support.com/update",
  "http://192.168.4.20/khanbank/login",
  "https://accounts.google.com.secure-login.xyz",
  "bit.ly/3xYzQ9a",
  "https://myaccount.google.com/security",
];

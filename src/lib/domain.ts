// Илгээгчийн хаягаас бүртгэлийн домэйн (eTLD+1) гаргах — энгийн хувилбар.
const MULTI_PART_TLDS = new Set([
  "co.uk", "org.uk", "ac.uk", "gov.uk", "com.au", "net.au", "co.jp", "co.kr", "com.br", "com.cn",
  "com.sg", "com.hk", "co.in", "co.nz", "com.tr", "com.mx", "gov.mn", "edu.mn", "org.mn", "com.mn",
]);

/** Хувийн шуудан — бүртгэл гэж тооцохгүй */
export const PERSONAL_MAIL_DOMAINS = new Set([
  "gmail.com", "googlemail.com", "yahoo.com", "outlook.com", "hotmail.com", "live.com",
  "icloud.com", "me.com", "proton.me", "protonmail.com", "mail.ru", "yandex.ru", "aol.com",
]);

export function senderEmail(fromHeader: string): string | null {
  const m = fromHeader.match(/<([^>]+)>/) ?? fromHeader.match(/([^\s<>"]+@[^\s<>"]+)/);
  return m ? m[1].trim().toLowerCase() : null;
}

export function senderDisplayName(fromHeader: string): string | null {
  const m = fromHeader.match(/^\s*"?([^"<]+?)"?\s*</);
  return m ? m[1].trim() : null;
}

export function registrableDomain(host: string): string {
  const parts = host.toLowerCase().replace(/\.$/, "").split(".");
  if (parts.length <= 2) return parts.join(".");
  const last2 = parts.slice(-2).join(".");
  if (MULTI_PART_TLDS.has(last2)) return parts.slice(-3).join(".");
  return last2;
}

export function senderDomain(fromHeader: string): string | null {
  const email = senderEmail(fromHeader);
  if (!email || !email.includes("@")) return null;
  return registrableDomain(email.split("@")[1]);
}

export function prettyNameFromDomain(domain: string): string {
  const base = domain.split(".")[0];
  return base.charAt(0).toUpperCase() + base.slice(1);
}

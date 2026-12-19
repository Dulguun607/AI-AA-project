import servicesJson from "../../config/services.json";
import ratesJson from "../../config/rates.json";

export interface ServiceDef {
  name: string;
  domains: string[];
  receiptSubjects: string[];
  category: string;
  cancelUrl?: string;
  accountUrl?: string;
  /**
   * §11.3 — гараар бөглөнө. amount байхгүй бол "нэг дансаа хуваалцах" гэсэн үг:
   * хоёр төлбөрөөс өндөр нь л үлдэнэ. Талбар огт байхгүй бол хэмнэлт харуулахгүй — тоо зохиохгүй.
   */
  familyPrice?: { amount?: number; currency?: "MNT" | "USD"; label: string; maxMembers?: number };
}

export const SERVICES: ServiceDef[] = servicesJson as ServiceDef[];

/** BR-06 — ханш нэг тогтмолоос уншина, огноотой нь харуулна */
export const RATE: { USD_MNT: number; asOf: string } = ratesJson;

export function serviceByDomain(domain: string): ServiceDef | undefined {
  const d = domain.toLowerCase();
  return SERVICES.find((s) => s.domains.some((x) => d === x || d.endsWith(`.${x}`)));
}

export function serviceByName(name: string): ServiceDef | undefined {
  const n = name.trim().toLowerCase();
  return SERVICES.find((s) => s.name.toLowerCase() === n);
}

export function toMnt(amount: number | null, currency: string | null): number | null {
  if (amount == null) return null;
  return currency === "USD" ? amount * RATE.USD_MNT : amount;
}

export function monthlyMnt(amount: number | null, currency: string | null, cycle: string | null): number {
  const mnt = toMnt(amount, currency);
  if (mnt == null) return 0;
  return cycle === "yearly" ? mnt / 12 : mnt;
}

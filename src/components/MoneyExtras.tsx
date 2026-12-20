"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Button, LinkButton } from "./ui";
import { fmtMnt, fmtUsd } from "@/lib/format";
import type { FamilyMoney, FamilyResponse, ZombieItem } from "@/lib/types";

/**
 * §12 BR-30 — зомби захиалга. "бололтой" (BR-24), хоёр товч (BR-25).
 * Улаан биш: энэ нь мөнгөний санал, аюулгүй байдлын эрсдэл биш.
 */
export function ZombieCards({ items, onChanged }: { items: ZombieItem[]; onChanged: () => void }) {
  const [busy, setBusy] = useState<string | null>(null);
  if (!items.length) return null;

  async function keep(id: string) {
    setBusy(id);
    try {
      await fetch(`/api/subscriptions/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ zombieDismissed: true }) });
      onChanged();
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="mt-6 space-y-2">
      {items.map((z) => {
        const amt = z.currency === "USD" && z.amount != null ? fmtUsd(z.amount) : z.amountMnt != null ? fmtMnt(z.amountMnt) : "";
        return (
          <div key={z.id} className="rounded-card border border-border border-l-4 border-l-brand bg-surface p-5 shadow-card">
            <p className="num">
              Та {z.name}-д {z.billingCycle === "yearly" ? "жилд" : "сард"} <span className="font-semibold">{amt}</span> төлж байна. Гэтэл тэднээс сүүлийн{" "}
              {z.monthsQuiet} сард нэг ч имэйл ирээгүй — хэрэглэхээ больсон бололтой.
            </p>
            <div className="mt-3 flex flex-wrap justify-end gap-2">
              <LinkButton href={z.cancelUrl} external>Цуцлах</LinkButton>
              <Button variant="secondary" loading={busy === z.id} onClick={() => keep(z.id)}>Үгүй, хэрэглэж байна</Button>
            </div>
          </div>
        );
      })}
    </div>
  );
}

const show = (m: FamilyMoney) =>
  m.currency === "USD" && m.billingCycle === "monthly" && m.amount != null ? fmtUsd(m.amount) : `${fmtMnt(m.monthlyMnt)}${m.billingCycle === "yearly" ? "/сар" : ""}`;

/**
 * §11 FR-29 — гэр бүлийн давхардал (олон гишүүн). BR-29: зөвхөн таны төлдөг, өөр гишүүн бас төлдөг
 * үйлчилгээний нэр ба дүн. Давхцал байхгүй бол блок огт render хийгдэхгүй.
 */
export function FamilyBlock({ reloadKey, className = "mt-10" }: { reloadKey: number; className?: string }) {
  const [data, setData] = useState<FamilyResponse | null>(null);
  useEffect(() => {
    fetch("/api/family", { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)).then(setData).catch(() => setData(null));
  }, [reloadKey]);

  if (!data || !data.items.length) {
    // Давхцалгүй бол блок огт гарахгүй (§11.4). Гишүүн нэмэх нь «Гэр бүл» цэсэнд.
    return null;
  }

  return (
    <section className={className}>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-[18px] font-bold text-navy">Давхар төлж буй үйлчилгээ</h2>
        <Link href="/family" className="num text-small text-text-2 hover:text-text">{data.memberCount} гишүүн</Link>
      </div>
      <p className="num mt-1">
        Гэр бүлд тань {data.items.length} үйлчилгээнд нэгээс олон хүн тус тусдаа төлж байна.
        {data.totalSavingMnt > 0 && <> Нийлүүлбэл сард ойролцоогоор {fmtMnt(data.totalSavingMnt)} хэмнэгдэж болзошгүй.</>}
      </p>
      <div className="mt-3 divide-y divide-border rounded-card border border-border bg-surface shadow-card">
        {data.items.map((i) => (
          <div key={i.name} className="num grid gap-x-4 gap-y-1 px-5 py-3 sm:grid-cols-[160px_1fr_auto] sm:items-start">
            <span className="font-semibold">{i.name}</span>
            <ul className="text-small text-text-2">
              {i.payers.map((p, k) => (
                <li key={k} className="truncate">
                  <span className={p.isMe ? "text-text" : ""}>{p.label}</span> {show(p.money)}
                </li>
              ))}
            </ul>
            <span className="sm:text-right">
              {i.familyLabel && (
                <>
                  <span>{i.familyLabel}{i.familyPriceMnt != null && `: ${i.plans ? `${i.plans} × ` : ""}${fmtMnt(i.familyPriceMnt)}`}</span>
                  {i.savingMnt != null && <span className="block text-good">→ ~{fmtMnt(i.savingMnt)} хэмнэнэ</span>}
                </>
              )}
            </span>
          </div>
        ))}
      </div>
      <p className="mt-2 text-small text-text-2">Зөвхөн таны төлдөг, өөр гишүүн бас төлдөг үйлчилгээ харагдана. Бусад мэдээлэл хуваалцагдахгүй.</p>
    </section>
  );
}

/**
 * Гэр бүлийн нэгтгэсэн тоо. BR-29: зөвхөн давхцсан үйлчилгээний дүнгээс тооцно — гишүүдийн бусад зардлыг харуулахгүй.
 */
export function FamilySummary() {
  const [data, setData] = useState<FamilyResponse | null>(null);
  useEffect(() => {
    fetch("/api/family", { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)).then(setData).catch(() => setData(null));
  }, []);
  if (!data) return null;
  const dupMonthly = data.items.reduce((t, i) => t + i.payers.reduce((a, p) => a + p.money.monthlyMnt, 0), 0);
  const tiles = [
    { label: "Гишүүд", value: String(Math.max(1, data.memberCount)), sub: data.memberCount > 1 ? "гэр бүлд нэгдсэн" : "зөвхөн та" },
    { label: "Давхар үйлчилгээ", value: String(data.items.length), sub: "нэгээс олон хүн төлдөг" },
    { label: "Давхар төлж буй", value: fmtMnt(dupMonthly), sub: "сард, нийлбэр дүн" },
  ];
  return (
    <div className="mb-6 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
      {tiles.map((t) => (
        <div key={t.label} className="rounded-card border border-border bg-surface p-5 shadow-card">
          <div className="text-small font-medium text-text-2">{t.label}</div>
          <div className="num mt-2 text-[26px] font-bold leading-[34px] text-navy">{t.value}</div>
          <div className="mt-1 text-small text-text-2">{t.sub}</div>
        </div>
      ))}
      <div className="rounded-card bg-navy p-5 text-white shadow-[0_8px_24px_rgba(11,31,94,.25)]">
        <div className="text-small font-medium text-lime">Хэмнэх боломж</div>
        <div className="num mt-2 text-[26px] font-bold leading-[34px]">{fmtMnt(data.totalSavingMnt * 12)}</div>
        <div className="mt-1 text-small text-white/70">{data.totalSavingMnt > 0 ? `жилд · сард ${fmtMnt(data.totalSavingMnt)}` : "гэр бүлийн багцаар"}</div>
      </div>
    </div>
  );
}

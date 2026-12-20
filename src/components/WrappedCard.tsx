"use client";
import { useState } from "react";
import { CountUp } from "./ui";
import { Icon, Logo } from "./icons";
import { fmtMnt } from "@/lib/format";
import type { TimelineResponse } from "@/lib/types";

/**
 * «Таны цахим амьдрал» — хуваалцаж болох товч дүгнэлт. Зөвхөн нэгтгэсэн тоо — имэйл, бүртгэлийн нэр хуваалцахгүй.
 */
export function WrappedCard({ data }: { data: TimelineResponse }) {
  const [copied, setCopied] = useState(false);
  if (!data.firstYear || data.totalAccounts === 0) return null;
  const now = new Date().getFullYear();
  const span = Math.max(now - data.firstYear, 1);
  const peak = data.years.find((y) => y.isPeak) ?? [...data.years].sort((a, b) => b.count - a.count)[0];
  const abandoned = data.years.reduce((t, y) => t + y.abandoned, 0);
  const perYear = Math.round((data.totalAccounts / span) * 10) / 10;

  const facts = [
    { k: "Нийт бүртгэл", v: <CountUp value={data.totalAccounts} />, s: `жилд дунджаар ${perYear}` },
    { k: "Оргил жил", v: <span className="num">{peak?.year ?? "—"}</span>, s: peak ? `${peak.count} шинэ бүртгэл` : "" },
    { k: "Мартагдсан", v: <CountUp value={abandoned} />, s: "хэрэглэхээ больсон бололтой" },
    data.estTotalMnt != null
      ? { k: "Захиалгад төлсөн", v: <CountUp value={data.estTotalMnt} format={fmtMnt} />, s: "ойролцоогоор, одоогийн үнээр" }
      : { k: "Хамгийн эртний", v: <span>{data.earliest?.name ?? "—"}</span>, s: data.earliest?.date.slice(0, 4) ?? "" },
  ];

  const text = [
    `Миний цахим ${span} жил (${data.firstYear}–${now}):`,
    `• ${data.totalAccounts} сайтад бүртгүүлсэн`,
    peak ? `• Оргил жил: ${peak.year} — ${peak.count} шинэ бүртгэл` : "",
    abandoned ? `• ${abandoned} бүртгэлээ мартсан бололтой` : "",
    data.estTotalMnt != null ? `• Захиалгад ойролцоогоор ${fmtMnt(data.estTotalMnt)} төлсөн` : "",
    "Сошиал мөр-өөр шалгав.",
  ].filter(Boolean).join("\n");

  const share = async () => {
    try {
      if (navigator.share) { await navigator.share({ title: "Миний цахим мөр", text }); return; }
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch { /* хэрэглэгч цуцалсан */ }
  };

  return (
    <div className="relative overflow-hidden rounded-card bg-gradient-to-br from-navy via-navy to-navy-2 p-6 text-white shadow-[0_10px_30px_rgba(11,31,94,.25)] sm:p-8">
      <div aria-hidden className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-lime/10 blur-2xl" />
      <div aria-hidden className="pointer-events-none absolute -bottom-24 left-1/3 h-56 w-56 rounded-full bg-brand/20 blur-2xl" />
      <div className="relative">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="text-[12px] font-bold uppercase tracking-[0.12em] text-lime">Таны цахим амьдрал</div>
            <h2 className="mt-2 text-[30px] font-bold leading-[38px] tracking-tight sm:text-[36px] sm:leading-[44px]">
              <span className="num text-lime">{span}</span> жил, <span className="num text-lime">{data.totalAccounts}</span> бүртгэл
            </h2>
            <p className="num mt-1 text-small text-white/70">{data.firstYear} оноос өнөөдрийг хүртэл</p>
          </div>
          <button type="button" onClick={share}
            className="inline-flex h-10 items-center gap-2 rounded-btn bg-white/10 px-4 text-small font-semibold text-white hover:bg-white/15">
            <Icon name={copied ? "check" : "share"} className="h-4 w-4" />{copied ? "Хуулагдлаа" : "Хуваалцах"}
          </button>
        </div>
        <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {facts.map((f) => (
            <div key={f.k} className="rounded-[12px] border border-white/10 bg-white/[0.06] p-4">
              <div className="text-[12px] font-medium text-white/60">{f.k}</div>
              <div className="mt-1 truncate text-[24px] font-bold leading-[32px]">{f.v}</div>
              <div className="truncate text-[12px] text-white/60">{f.s}</div>
            </div>
          ))}
        </div>
        <div className="mt-5 flex items-center justify-between gap-2 text-[12px] text-white/50">
          <span>Зөвхөн нэгтгэсэн тоо хуваалцагдана — имэйл, сайтын нэр орохгүй.</span>
          <span className="hidden opacity-80 sm:block [&_*]:!text-white"><Logo size="sm" /></span>
        </div>
      </div>
    </div>
  );
}

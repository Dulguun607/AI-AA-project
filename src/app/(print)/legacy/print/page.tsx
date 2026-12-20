"use client";
import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { cycleLabel, fmtDate, fmtMnt, fmtMonthDay, fmtUsd, fmtYearMonth, monthsSince } from "@/lib/format";
import type { LegacyResponse } from "@/lib/types";
import { CHOICE_LABEL, EMPTY_PLAN, loadPlan, planKey, type LegacyPlan } from "@/lib/legacyPlan";

// §10.3 — A4 хэвлэх харагдац. BR-28: token, нууц үг, хэш, картын 4 орон ОРОХГҮЙ.
// Цаасан дээр хэвлэгдэх тул улаан өнгө ашиглахгүй. Холбоосыг текстээр (дарах биш) бичнэ.
const strip = (url: string | null) => (url ? url.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "") : "—");

function Rule({ title, right }: { title: string; right?: string }) {
  return (
    <div className="mt-7 flex items-baseline gap-3 border-b border-black pb-1">
      <h2 className="text-[13px] font-semibold tracking-wide">{title}</h2>
      <span className="flex-1" />
      {right && <span className="num font-mono text-[12px]">{right}</span>}
    </div>
  );
}

function LegacyPrint() {
  const params = useSearchParams();
  const router = useRouter();
  const [data, setData] = useState<LegacyResponse | null>(null);
  const [error, setError] = useState(false);
  const [plan, setPlan] = useState<LegacyPlan>(EMPTY_PLAN);
  const trustee = params.get("trustee") || plan.trustee;

  useEffect(() => {
    fetch("/api/legacy", { cache: "no-store" })
      .then((r) => {
        if (r.status === 401) { router.replace("/"); return null; }
        if (!r.ok) throw new Error();
        return r.json();
      })
      .then((d) => {
        if (!d) return;
        // Заавар зөвхөн хөтчид хадгалагддаг — эзэмшигчийн имэйлээр уншина
        try { setPlan(loadPlan(localStorage.getItem(planKey(d.owner)))); } catch { /* заавар алга */ }
        setData(d);
      })
      .catch(() => setError(true));
  }, [router]);

  useEffect(() => {
    if (data && params.get("print") === "1") setTimeout(() => window.print(), 300);
  }, [data, params]);

  if (error) return <p className="p-8">Баримт үүсгэж чадсангүй. Дахин оролдоно уу.</p>;
  if (!data) return <p className="p-8 text-[#6B7280]">Баримт бэлдэж байна…</p>;

  return (
    <div className="min-h-screen bg-white text-black print:min-h-0">
      <div className="mx-auto flex max-w-[210mm] justify-end gap-2 px-[16mm] pt-6 print:hidden">
        <button onClick={() => window.close()} className="h-9 rounded-btn border border-border px-3 text-small">Хаах</button>
        <button onClick={() => window.print()} className="h-9 rounded-btn bg-brand px-3 text-small font-medium text-white">Хэвлэх / PDF</button>
      </div>

      <article className="mx-auto max-w-[210mm] px-[16mm] py-8 text-[12px] leading-[18px] print:p-0">
        <header className="border-y-2 border-black py-3">
          <h1 className="text-[18px] font-semibold tracking-wide">ЦАХИМ ХӨРӨНГИЙН БҮРТГЭЛ</h1>
        </header>
        <dl className="num mt-3 grid grid-cols-[120px_1fr] gap-y-0.5 font-mono">
          <dt>Эзэмшигч</dt><dd>{data.owner}</dd>
          <dt>Үүсгэсэн</dt><dd>{fmtDate(data.generatedAt)}</dd>
          <dt>Итгэмжит хүн</dt><dd>{trustee || "—"}</dd>
          <dt>Эх сурвалж</dt><dd>Сошиал мөр · Gmail-ийн автомат илрүүлэлт</dd>
        </dl>

        <Rule title="1. ТӨЛБӨРТЭЙ ЗАХИАЛГА" right={`${data.subscriptions.length} мөр`} />
        <p className="num mt-2 font-mono">
          Сарын нийт {fmtMnt(data.monthlyTotal)} · Жилийн нийт {fmtMnt(data.yearlyTotal)}<br />
          Ханш 1 USD = {fmtMnt(data.rate.usdMnt)} ({fmtDate(data.rate.asOf)})
        </p>
        <table className="num mt-2 w-full font-mono">
          <tbody>
            {data.subscriptions.map((s) => (
              <tr key={s.name} className="break-inside-avoid align-top">
                <td className="py-1 pr-2 font-sans font-semibold">
                  {s.name}
                  <div className="font-mono text-[10.5px] font-normal">Цуцлах: {strip(s.cancelUrl)}</div>
                </td>
                <td className="py-1 pr-2 text-right">
                  {s.currency === "USD" && s.amount != null ? `${fmtUsd(s.amount)} / ` : ""}
                  {s.amountMnt != null ? fmtMnt(s.amountMnt) : "—"}
                </td>
                <td className="py-1 pr-2">{cycleLabel(s.billingCycle)}</td>
                <td className="py-1 pr-2 text-right">{s.nextPaymentDate ? `${fmtMonthDay(s.nextPaymentDate)}-нд` : "—"}</td>
                <td className="py-1 text-right font-sans font-semibold">{plan.choices[`sub:${s.name}`] ? CHOICE_LABEL[plan.choices[`sub:${s.name}`]] : ""}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <Rule title="2. БҮРТГЭЛТЭЙ САЙТ" right={`${data.accounts.length} мөр`} />
        <table className="num mt-2 w-full font-mono">
          <tbody>
            {data.accounts.map((a) => (
              <tr key={a.domain} className="break-inside-avoid align-top">
                <td className="py-0.5 pr-2 font-sans font-semibold">
                  {a.name}
                  <div className="font-mono text-[10.5px] font-normal">Устгах: {strip(a.deleteUrl)}</div>
                </td>
                <td className="py-0.5 pr-2">{a.domain}</td>
                <td className="py-0.5 pr-2">{a.firstSeenAt ? `${fmtYearMonth(a.firstSeenAt)}-аас` : "—"}</td>
                <td className="py-0.5 pr-2">
                  {a.isActive ? "идэвхтэй" : monthsSince(a.lastEmailAt) >= 24 ? "24+ сар идэвхгүй" : "12+ сар идэвхгүй"}
                </td>
                <td className="py-0.5 text-right font-sans font-semibold">{plan.choices[`acc:${a.domain}`] ? CHOICE_LABEL[plan.choices[`acc:${a.domain}`]] : ""}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <Rule title="3. АНХААРАХ" />
        <p className="num mt-2">
          {data.breachedCount > 0
            ? <>{data.breachedCount} бүртгэл мэдэгдэж буй алдагдалд өртсөн.{data.breachedWithPayment > 0 && <> Эдгээрээс {data.breachedWithPayment}-д одоо ч төлбөр хийгдэж байна.</>}</>
            : "Мэдэгдэж буй алдагдалд өртсөн бүртгэл илрээгүй."}
        </p>

        <Rule title="4. ТЭМДЭГЛЭЛ" />
        {Object.keys(plan.choices).length > 0 && <p className="mt-2">Мөр бүрийн баруун талын «Устгах / Цуцлах / Дурсгалын болгох / Шилжүүлэх» нь эзэмшигчийн үлдээсэн заавар.</p>}
        <p className="mt-2">Энэ баримтад нууц үг, нэвтрэх эрх байхгүй.</p>
        <p>Жагсаалт нь Gmail-ийн имэйлээс автоматаар сэргээгдсэн бөгөөд бүрэн гүйцэд байх баталгаагүй.</p>
        <p>Сошиал мөр хуулийн зөвлөгөө өгөхгүй.</p>
        <div className="mt-4 border-b-2 border-black" />
      </article>
    </div>
  );
}

export default function Page() {
  return <Suspense><LegacyPrint /></Suspense>;
}

"use client";
import { useEffect, useState } from "react";
import { Button, Card, DarkPanel, Eyebrow, PageHeader, Skeleton, inputCls } from "@/components/ui";
import { Icon } from "@/components/icons";
import { fmtMnt } from "@/lib/format";
import type { SubscriptionsResponse } from "@/lib/types";

// §10 — Өв «Маргааш, миний дараа». FR-28. Dead-man switch, хуулийн механизм БАЙХГҮЙ — зөвхөн баримт.
export default function LegacyPage() {
  const [money, setMoney] = useState<SubscriptionsResponse | null>(null);
  const [accounts, setAccounts] = useState<number | null>(null);
  const [trustee, setTrustee] = useState("");

  useEffect(() => {
    fetch("/api/subscriptions", { cache: "no-store" }).then((r) => r.json()).then(setMoney).catch(() => {});
    fetch("/api/footprint", { cache: "no-store" }).then((r) => r.json()).then((d) => setAccounts(d.total ?? 0)).catch(() => setAccounts(0));
  }, []);

  // Итгэмжит хүний нэр серверт хадгалагдахгүй — зөвхөн хэвлэх хуудасны URL-д
  const printUrl = (autoPrint: boolean) => {
    const q = new URLSearchParams();
    if (trustee.trim()) q.set("trustee", trustee.trim().slice(0, 80));
    if (autoPrint) q.set("print", "1");
    const qs = q.toString();
    return `/legacy/print${qs ? `?${qs}` : ""}`;
  };

  return (
    <div>
      <PageHeader eyebrow="Маргааш" title="Өв"
        description="Хүн алга болоход түүний цахим бүртгэлийг хэн ч олохгүй. Монголд энэ асуудал эрх зүйн хувьд шийдэгдээгүй. Бид таны жагсаалтыг гаргаж өгнө." />
      <div className="grid items-start gap-6 lg:grid-cols-[1fr_360px]">
      <Card className="p-6">
        <h2 className="text-[18px] font-bold text-navy">Цахим хөрөнгийн бүртгэл</h2>
        {money && accounts != null ? (
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <div className="rounded-btn bg-bg p-4">
              <div className="text-small text-text-2">Төлбөртэй захиалга</div>
              <div className="num mt-1 text-[24px] font-bold text-navy">{money.activeCount}</div>
              <div className="num text-small text-text-2">сард {fmtMnt(money.monthlyTotal)}</div>
            </div>
            <div className="rounded-btn bg-bg p-4">
              <div className="text-small text-text-2">Бүртгэлтэй сайт</div>
              <div className="num mt-1 text-[24px] font-bold text-navy">{accounts}</div>
              <div className="text-small text-text-2">Цуцлах, устгах холбоостой</div>
            </div>
          </div>
        ) : (
          <div className="mt-3 space-y-2"><Skeleton className="h-4 w-64" /><Skeleton className="h-4 w-40" /><Skeleton className="h-4 w-56" /></div>
        )}
        <label className="mt-5 block text-small font-semibold text-navy">
          Итгэмжит хүний нэр
          <input className={`${inputCls} mt-1`} value={trustee} maxLength={80} onChange={(e) => setTrustee(e.target.value)} placeholder="Жишээ: Б. Дөлгөөн" />
        </label>
        <div className="mt-4 flex flex-wrap gap-2">
          <Button onClick={() => window.open(printUrl(false), "_blank", "noopener")}>Баримт үүсгэх</Button>
          <Button variant="secondary" onClick={() => window.open(printUrl(true), "_blank", "noopener")}>PDF татах</Button>
        </div>
      </Card>

      <DarkPanel>
        <Eyebrow onDark>Аюулгүй байдал</Eyebrow>
        <h2 className="mt-2 text-[20px] font-bold">Энэ баримтад юу ОРОХГҮЙ</h2>
        <ul className="mt-4 space-y-2">
          {["Нууц үг ба хэш", "Gmail холболтын түлхүүр", "Имэйлийн агуулга", "Бүтэн картын дугаар"].map((t) => (
            <li key={t} className="flex items-center gap-2.5 rounded-btn border border-white/10 bg-white/[0.05] px-3 py-2 text-small">
              <Icon name="lock" className="h-4 w-4 text-lime" />{t}
            </li>
          ))}
        </ul>
        <p className="mt-4 text-small text-white/70">
          Баримтыг хэвлээд битүүмжилсэн дугтуйнд хийх, эсвэл нотариатад хадгалуулахыг зөвлөж байна. Бид хуулийн зөвлөгөө өгөхгүй.
        </p>
      </DarkPanel>
      </div>
    </div>
  );
}

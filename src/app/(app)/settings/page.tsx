"use client";
import { useEffect, useState } from "react";
import { useShellStatus } from "@/components/shellStatus";
import { Button, Card, Modal, PageHeader, Skeleton, inputCls } from "@/components/ui";
import { fmtDate } from "@/lib/format";

// §7 — FR-14
export default function SettingsPage() {
  const { status } = useShellStatus();
  const [days, setDays] = useState<number | "">("");
  const [saved, setSaved] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [delOpen, setDelOpen] = useState(false);
  const [confirmText, setConfirmText] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => { if (status?.reminderDays) setDays(status.reminderDays); }, [status?.reminderDays]);

  if (!status?.loggedIn) return <div className="space-y-4"><Skeleton className="h-32" /><Skeleton className="h-24" /><Skeleton className="h-32" /></div>;

  async function saveDays(v: number) {
    setSaved("saving");
    const r = await fetch("/api/account", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ reminderDays: v }) });
    setSaved(r.ok ? "saved" : "error");
  }

  async function remove(disconnectOnly: boolean) {
    setBusy(true);
    try {
      const r = await fetch(`/api/account${disconnectOnly ? "?disconnect=1" : ""}`, { method: "DELETE" });
      if (r.ok) window.location.href = "/";
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="max-w-[760px] space-y-6">
      <PageHeader eyebrow="Акаунт" title="Тохиргоо" description="Холболт, сануулга, өгөгдлөө эндээс удирдана." />

      <Card className="p-6">
        <h2 className="text-[18px] font-bold text-navy">Холбоотой акаунт</h2>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div>{status.email}</div>
            <div className="num text-small text-text-2">Холбогдсон: {fmtDate(status.connectedAt ?? null)}</div>
          </div>
          <Button variant="secondary" loading={busy} onClick={() => remove(true)}>Салгах</Button>
        </div>
        <p className="mt-2 text-small text-text-2">Салгавал Google-ийн эрх цуцлагдана. Илэрсэн өгөгдөл хадгалагдана.</p>
      </Card>

      <Card className="p-6">
        <h2 className="text-[18px] font-bold text-navy">Сануулга</h2>
        <div className="mt-3 flex items-center gap-2">
          <span>Төлбөрийн өмнө</span>
          <input type="number" min={1} max={30} className={`${inputCls.replace("w-full", "")} num w-24`} value={days}
            onChange={(e) => setDays(e.target.value === "" ? "" : Number(e.target.value))}
            onBlur={() => typeof days === "number" && days >= 1 && days <= 30 && saveDays(days)} />
          <span>хоног</span>
          <span className="text-small text-text-2" aria-live="polite">
            {saved === "saving" ? "Хадгалж байна…" : saved === "saved" ? "Хадгалагдлаа" : saved === "error" ? "1–30 хооронд оруулна уу" : ""}
          </span>
        </div>
      </Card>

      <Card className="p-6">
        <h2 className="text-[18px] font-bold text-navy">Өгөгдөл</h2>
        <div className="mt-3 flex items-center justify-between gap-3">
          <span>Миний бүх өгөгдлийг татах</span>
          <a href="/api/account/export" className="inline-flex h-11 items-center rounded-btn border-[1.5px] border-[#C3CDE3] bg-surface px-5 font-semibold text-navy shadow-[0_1px_2px_rgba(11,31,94,.06)] hover:border-navy/60 hover:bg-navy/[0.03]">JSON татах</a>
        </div>
        <div className="mt-3 flex items-center justify-between gap-3 border-t border-border pt-3">
          <span>Бүх өгөгдлийг устгах</span>
          <Button variant="secondary" onClick={() => { setConfirmText(""); setDelOpen(true); }}>Устгах</Button>
        </div>
      </Card>

      {/* Устгах товчийг улаанаар БУДАХГҮЙ — улаан нь зөвхөн эрсдэлийн зэрэгт */}
      <Modal open={delOpen} onClose={() => setDelOpen(false)} title="Бүх өгөгдлийг устгах уу?">
        <p className="num">
          Таны холболт, илэрсэн {status.counts?.subscriptions ?? 0} захиалга, {status.counts?.accounts ?? 0} бүртгэл бүгд устана. Энэ үйлдлийг буцаах боломжгүй.
        </p>
        <label className="mt-4 block text-small text-text-2">
          Баталгаажуулахын тулд &quot;УСТГАХ&quot; гэж бичнэ үү
          <input className={`${inputCls} mt-1`} value={confirmText} onChange={(e) => setConfirmText(e.target.value)} autoFocus />
        </label>
        <div className="mt-6 flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setDelOpen(false)}>Болих</Button>
          <Button variant="secondary" disabled={confirmText !== "УСТГАХ"} loading={busy} onClick={() => remove(false)}>Устгах</Button>
        </div>
      </Modal>
    </div>
  );
}

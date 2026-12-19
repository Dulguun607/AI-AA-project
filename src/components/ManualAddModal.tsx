"use client";
import { useState, type FormEvent } from "react";
import { Button, Modal, inputCls } from "./ui";

// FR-08 — гараар нэмэх
export function ManualAddModal({ open, onClose, onAdded }: { open: boolean; onClose: () => void; onAdded: () => void }) {
  const [form, setForm] = useState({ name: "", amount: "", currency: "MNT", billingCycle: "monthly", nextPaymentDate: "" });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const set = (k: keyof typeof form) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [k]: e.target.value }));

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    try {
      const r = await fetch("/api/subscriptions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, amount: Number(form.amount), nextPaymentDate: form.nextPaymentDate || null }),
      });
      if (!r.ok) {
        setErr((await r.json().catch(() => ({}))).error ?? "Хадгалж чадсангүй");
        return;
      }
      setForm({ name: "", amount: "", currency: "MNT", billingCycle: "monthly", nextPaymentDate: "" });
      onAdded();
      onClose();
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="Захиалга гараар нэмэх">
      <form onSubmit={submit} className="flex flex-col gap-3">
        <label className="text-small text-text-2">Нэр
          <input required className={`${inputCls} mt-1`} value={form.name} onChange={set("name")} placeholder="Жишээ: Netflix" />
        </label>
        <div className="grid grid-cols-[1fr_110px] gap-2">
          <label className="text-small text-text-2">Дүн
            <input required type="number" min="0" step="0.01" inputMode="decimal" className={`${inputCls} num mt-1`} value={form.amount} onChange={set("amount")} />
          </label>
          <label className="text-small text-text-2">Валют
            <select className={`${inputCls} mt-1`} value={form.currency} onChange={set("currency")}>
              <option value="MNT">MNT ₮</option>
              <option value="USD">USD $</option>
            </select>
          </label>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <label className="text-small text-text-2">Мөчлөг
            <select className={`${inputCls} mt-1`} value={form.billingCycle} onChange={set("billingCycle")}>
              <option value="monthly">Сар бүр</option>
              <option value="yearly">Жил бүр</option>
            </select>
          </label>
          <label className="text-small text-text-2">Дараагийн огноо
            <input type="date" className={`${inputCls} mt-1`} value={form.nextPaymentDate} onChange={set("nextPaymentDate")} />
          </label>
        </div>
        {err && <p className="text-small text-text">{err}</p>}
        <div className="mt-2 flex justify-end gap-2">
          <Button type="button" variant="ghost" onClick={onClose}>Болих</Button>
          <Button type="submit" loading={busy}>Нэмэх</Button>
        </div>
      </form>
    </Modal>
  );
}

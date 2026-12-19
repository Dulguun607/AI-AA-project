"use client";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Badge, Button, Card, Modal, Skeleton, inputCls } from "./ui";
import { fmtDate } from "@/lib/format";
import type { FamilyMembersResponse } from "@/lib/types";

export const SHARED_NOTE = (
  <ul className="mt-2 space-y-1 text-small text-text-2">
    <li><span className="text-text">Хуваалцагдана:</span> таны төлдөг үйлчилгээг өөр гишүүн бас төлж байвал зөвхөн тэр үйлчилгээний нэр ба дүн</li>
    <li><span className="text-text">Хуваалцагдахгүй:</span> бусад захиалга, бүртгэл, эрсдэл, огноо, картын мэдээлэл</li>
  </ul>
);

async function api(path: string, init?: RequestInit) {
  const r = await fetch(path, { ...init, headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) } });
  const body = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(body.error ?? "Алдаа гарлаа");
  return body;
}

type Confirm = { kind: "leave" } | { kind: "remove"; userId: string; email: string } | null;

/** FR-29 — олон гишүүнтэй гэр бүл. Гишүүн бүр урилгаа Gmail-ээрээ баталгаажуулна. */
export function FamilyMembers() {
  const [data, setData] = useState<FamilyMembersResponse | null>(null);
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [link, setLink] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [confirm, setConfirm] = useState<Confirm>(null);

  const load = useCallback(async () => {
    try {
      setData(await api("/api/family/members"));
    } catch {
      setData(null);
    }
  }, []);
  useEffect(() => { load(); }, [load]);

  async function run(fn: () => Promise<void>) {
    setBusy(true);
    setMsg(null);
    try {
      await fn();
      await load();
    } catch (e) {
      setMsg((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function invite(e: FormEvent) {
    e.preventDefault();
    await run(async () => {
      const res = await api("/api/family/invites", { method: "POST", body: JSON.stringify({ email }) });
      setEmail("");
      setCopied(false);
      if (res.sent) {
        setLink(null);
        setMsg(`Урилга ${res.email} руу илгээгдлээ. Тэр хүн Gmail-ээ шалгаад баталгаажуулна.`);
      } else {
        setLink(res.link);
        setMsg(`Имэйл илгээх тохиргоо хийгдээгүй байна. Доорх холбоосыг хуулж ${res.email} руу өөрөө илгээнэ үү.`);
      }
    });
  }

  if (!data) return <Card className="p-6"><Skeleton className="h-6 w-32" /><Skeleton className="mt-3 h-10" /></Card>;
  const hh = data.household;
  const total = (hh?.members.length ?? 1) + data.outgoing.length;

  return (
    <Card className="p-6">
      <div id="family" />
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="text-[18px] font-bold text-navy">Гишүүд</h2>
        {hh && <span className="num text-small text-text-2">{hh.members.length} / {hh.maxMembers} гишүүн</span>}
      </div>
      {!hh && <p className="mt-1 text-text-2">Гэр бүлийн гишүүдээ нэмбэл та нар аль үйлчилгээнд тус тусдаа төлж байгааг харуулна. Гишүүн бүр өөрийн Gmail-ээр баталгаажуулна.</p>}
      {SHARED_NOTE}

      {/* Ирсэн урилга */}
      {data.incoming.map((i) => (
        <div key={i.id} className="mt-4 rounded-btn border border-border bg-bg p-4">
          <p><span className="font-semibold">{i.inviterEmail}</span> таныг гэр бүлдээ урьсан байна.</p>
          <p className="num text-small text-text-2">{fmtDate(i.expiresAt)} хүртэл хүчинтэй</p>
          {hh && <p className="mt-1 text-small text-text-2">Нэгдэхийн тулд эхлээд одоогийн гэр бүлээсээ гарна.</p>}
          <div className="mt-3 flex gap-2">
            <Button loading={busy} disabled={!!hh} onClick={() => run(() => api("/api/family/invites/respond", { method: "POST", body: JSON.stringify({ inviteId: i.id, action: "accept" }) }))}>Батлах</Button>
            <Button variant="ghost" disabled={busy} onClick={() => run(() => api("/api/family/invites/respond", { method: "POST", body: JSON.stringify({ inviteId: i.id, action: "decline" }) }))}>Татгалзах</Button>
          </div>
        </div>
      ))}

      {/* Гишүүд */}
      {hh && (
        <ul className="mt-4 divide-y divide-border rounded-btn border border-border">
          {hh.members.map((m) => (
            <li key={m.userId} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
              <div className="flex items-center gap-2">
                <span>{m.email}</span>
                {m.isMe && <Badge>Та</Badge>}
                {m.role === "owner" && <Badge tone="brand">Эзэмшигч</Badge>}
              </div>
              {m.isMe ? (
                <Button variant="ghost" onClick={() => setConfirm({ kind: "leave" })}>Гэр бүлээс гарах</Button>
              ) : hh.isOwner ? (
                <Button variant="ghost" onClick={() => setConfirm({ kind: "remove", userId: m.userId, email: m.email })}>Хасах</Button>
              ) : null}
            </li>
          ))}
        </ul>
      )}

      {/* Илгээсэн урилгууд */}
      {data.outgoing.length > 0 && (
        <ul className="mt-3 space-y-2">
          {data.outgoing.map((o) => (
            <li key={o.id} className="flex flex-wrap items-center justify-between gap-3 rounded-btn border border-dashed border-border px-4 py-3">
              <div>
                <div>{o.email}</div>
                <div className="num text-small text-text-2">Баталгаажуулахыг хүлээж байна · {fmtDate(o.expiresAt)} хүртэл</div>
              </div>
              <Button variant="ghost" disabled={busy} onClick={() => run(async () => { await api(`/api/family/invites/${o.id}`, { method: "DELETE" }); setLink(null); })}>Цуцлах</Button>
            </li>
          ))}
        </ul>
      )}

      {data.canInvite ? (
        <form onSubmit={invite} className="mt-4 flex flex-col gap-2 sm:flex-row">
          <input type="email" required className={inputCls} placeholder="Гишүүний Gmail хаяг" aria-label="Гишүүний имэйл" value={email} onChange={(e) => setEmail(e.target.value)} />
          <Button type="submit" loading={busy}>Гишүүн нэмэх</Button>
        </form>
      ) : (
        <p className="num mt-4 text-small text-text-2">Гэр бүл дээд тал нь {data.maxMembers} гишүүнтэй ({total} гишүүн ба хүлээгдэж буй урилга).</p>
      )}

      {msg && <p className="mt-3 text-small text-text">{msg}</p>}
      {link && (
        <div className="mt-2 flex gap-2">
          <input readOnly className={`${inputCls} font-mono text-small`} value={link} onFocus={(e) => e.target.select()} aria-label="Урилгын холбоос" />
          <Button variant="secondary" onClick={async () => { await navigator.clipboard.writeText(link); setCopied(true); }}>{copied ? "Хуулсан" : "Хуулах"}</Button>
        </div>
      )}

      <Modal open={!!confirm} onClose={() => setConfirm(null)} title={confirm?.kind === "remove" ? "Гишүүнийг хасах уу?" : "Гэр бүлээс гарах уу?"}>
        <p>
          {confirm?.kind === "remove"
            ? `${confirm.email} гэр бүлээс хасагдана. Дахин нэмэх бол шинэ урилга илгээнэ.`
            : "Та гэр бүлээс гарна. Таны захиалга бусад гишүүдэд харагдахаа болино."}
          {hh && hh.members.length === 2 && " Ганц гишүүн үлдэх тул гэр бүл татан буугдана."}
        </p>
        <div className="mt-6 flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setConfirm(null)}>Болих</Button>
          <Button variant="secondary" loading={busy} onClick={() => run(async () => {
            if (confirm?.kind === "remove") await api(`/api/family/members/${confirm.userId}`, { method: "DELETE" });
            else await api("/api/family/members", { method: "DELETE" });
            setConfirm(null);
          })}>{confirm?.kind === "remove" ? "Хасах" : "Гарах"}</Button>
        </div>
      </Modal>
    </Card>
  );
}

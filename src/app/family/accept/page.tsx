"use client";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { TopBar, MockBanner } from "@/components/TopBar";
import { Button, Card, LinkButton, Notice } from "@/components/ui";
import { useStatus } from "@/components/useStatus";
import { fmtDate } from "@/lib/format";

type Lookup =
  | { state: "invalid"; loggedInEmail: string | null; mock: boolean }
  | { state: "expired" | "used"; inviterEmail: string; loggedInEmail: string | null; mock: boolean }
  | { state: "ok"; inviterEmail: string; inviterName: string | null; inviteeEmail: string; expiresAt: string; memberCount: number; loggedInEmail: string | null; mock: boolean };

// Урилгын холбоос: нөгөө тал Gmail-ээрээ нэвтэрч баталгаажуулна.
function Accept() {
  const token = useSearchParams().get("token") ?? "";
  const { status } = useStatus();
  const [inv, setInv] = useState<Lookup | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [done, setDone] = useState<"accepted" | "declined" | null>(null);

  useEffect(() => {
    fetch(`/api/family/invites/lookup?token=${encodeURIComponent(token)}`, { cache: "no-store" }).then((r) => r.json()).then(setInv).catch(() => setInv({ state: "invalid", loggedInEmail: null, mock: false }));
  }, [token]);

  const here = `/family/accept?token=${encodeURIComponent(token)}`;
  const loginUrl = (mockEmail?: string) => `/api/auth/login?next=${encodeURIComponent(here)}${mockEmail ? `&mockEmail=${encodeURIComponent(mockEmail)}` : ""}`;

  async function respond(action: "accept" | "decline") {
    setBusy(true);
    setErr(null);
    try {
      const r = await fetch("/api/family/invites/respond", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token, action }) });
      const b = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(b.error ?? "Алдаа гарлаа");
      setDone(action === "accept" ? "accepted" : "declined");
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function switchAccount(target: string) {
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.href = loginUrl(inv?.mock ? target : undefined);
  }

  let body: React.ReactNode = <p className="text-text-2">Урилгыг шалгаж байна…</p>;
  if (inv?.state === "invalid") body = <p>Урилга олдсонгүй эсвэл холбоос буруу байна.</p>;
  else if (inv?.state === "expired") body = <p>{inv.inviterEmail}-ийн илгээсэн урилгын хугацаа дууссан байна. Шинэ урилга илгээхийг хүснэ үү.</p>;
  else if (inv?.state === "used") body = <p>Энэ урилга аль хэдийн ашиглагдсан эсвэл цуцлагдсан байна.</p>;
  else if (done === "accepted") {
    const hasData = (status?.counts?.subscriptions ?? 0) > 0;
    body = (
      <>
        <h1 className="text-[30px] font-bold leading-[38px] tracking-tight text-navy">Холбогдлоо</h1>
        <p className="mt-2 text-text-2">Та {inv?.state === "ok" && inv.inviterEmail}-ийн гэр бүлд нэгдлээ. Давхцсан захиалга Мөнгө таб дээр харагдана.</p>
        <div className="mt-5">{hasData ? <LinkButton href="/money">Төлбөр рүү очих</LinkButton> : <LinkButton href="/scan">Шуудангаа скан хийх</LinkButton>}</div>
      </>
    );
  } else if (done === "declined") body = <p>Урилгаас татгалзлаа.</p>;
  else if (inv?.state === "ok") {
    const match = inv.loggedInEmail?.toLowerCase() === inv.inviteeEmail.toLowerCase();
    body = (
      <>
        <h1 className="text-[30px] font-bold leading-[38px] tracking-tight text-navy">Гэр бүлийн урилга</h1>
        <p className="mt-2"><span className="font-semibold">{inv.inviterName ? `${inv.inviterName} (${inv.inviterEmail})` : inv.inviterEmail}</span> таныг Сошиал мөр дээр гэр бүлдээ урьж байна.</p>
        {inv.memberCount > 1 && <p className="num mt-1 text-small text-text-2">Одоо {inv.memberCount} гишүүнтэй гэр бүл.</p>}
        <ul className="mt-4 space-y-1 rounded-btn border border-border bg-bg p-4 text-small">
          <li><span className="font-semibold">Хуваалцагдана:</span> таны төлдөг үйлчилгээг өөр гишүүн бас төлж байвал зөвхөн тэр үйлчилгээний нэр ба дүн</li>
          <li><span className="font-semibold">Хуваалцагдахгүй:</span> бусад захиалга, бүртгэл, эрсдэл, огноо, картын мэдээлэл</li>
          <li className="text-text-2">Хэзээ ч Тохиргооноос салгаж болно</li>
        </ul>
        <p className="num mt-2 text-small text-text-2">{fmtDate(inv.expiresAt)} хүртэл хүчинтэй</p>

        {!inv.loggedInEmail && (
          <div className="mt-5">
            <p className="mb-3">Баталгаажуулахын тулд <span className="font-semibold">{inv.inviteeEmail}</span> хаягаараа Google-ээр нэвтэрнэ үү.</p>
            {inv.mock ? (
              <LinkButton href={loginUrl(inv.inviteeEmail)} className="w-full">Туршилт: {inv.inviteeEmail} болж нэвтрэх</LinkButton>
            ) : (
              <LinkButton href={loginUrl()} className="w-full">Google-ээр нэвтрэх</LinkButton>
            )}
          </div>
        )}
        {inv.loggedInEmail && !match && (
          <div className="mt-5">
            <Notice action={<Button variant="secondary" onClick={() => switchAccount(inv.inviteeEmail)}>Акаунт солих</Button>}>
              Та {inv.loggedInEmail}-ээр нэвтэрсэн байна. Урилга {inv.inviteeEmail} руу илгээгдсэн.
            </Notice>
          </div>
        )}
        {match && (
          <div className="mt-5 flex gap-2">
            <Button loading={busy} onClick={() => respond("accept")}>Батлах</Button>
            <Button variant="ghost" disabled={busy} onClick={() => respond("decline")}>Татгалзах</Button>
          </div>
        )}
        {err && <p className="mt-3 text-small">{err}</p>}
      </>
    );
  }

  return (
    <>
      <TopBar status={status} />
      {status?.mock && <MockBanner />}
      <main className="mx-auto max-w-[560px] px-4 py-12">
        <Card className="p-6">{body}</Card>
      </main>
    </>
  );
}

export default function Page() {
  return <Suspense><Accept /></Suspense>;
}

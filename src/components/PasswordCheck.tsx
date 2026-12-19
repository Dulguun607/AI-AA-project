"use client";
// FR-23 · BR-21, BR-22
// Нууц үг, бүтэн хэш, suffix, count — аль нь ч сервер рүү явахгүй, зөвхөн state-д.
// /api/password-check гэсэн endpoint БАЙХГҮЙ. Зөвхөн хэшийн эхний 5 тэмдэгт pwnedpasswords руу явна.
import { useState, type FormEvent } from "react";
import Link from "next/link";
import { Badge, Button, Card, inputCls } from "./ui";
import { Icon } from "./icons";

type Result = { kind: "clean" } | { kind: "pwned"; count: number } | { kind: "error" };

async function pwnedCount(pw: string): Promise<number> {
  const buf = await crypto.subtle.digest("SHA-1", new TextEncoder().encode(pw));
  const hash = [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("").toUpperCase();
  const prefix = hash.slice(0, 5);
  const suffix = hash.slice(5);
  const res = await fetch(`https://api.pwnedpasswords.com/range/${prefix}`, { cache: "no-store", referrerPolicy: "no-referrer" });
  if (!res.ok) throw new Error(String(res.status));
  const text = await res.text();
  const line = text.split("\n").find((l) => l.startsWith(suffix));
  return line ? parseInt(line.split(":")[1], 10) : 0;
}

export function PasswordCheck({ loggedIn = false }: { loggedIn?: boolean }) {
  const [pw, setPw] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Result | null>(null);

  async function check(e?: FormEvent) {
    e?.preventDefault();
    if (!pw || busy) return;
    setBusy(true);
    setResult(null);
    try {
      const count = await pwnedCount(pw);
      setResult(count > 0 ? { kind: "pwned", count } : { kind: "clean" });
    } catch {
      setResult({ kind: "error" }); // таамаглал гаргахгүй (BR-24)
    } finally {
      setPw(""); // шалгасны дараа input-ыг цэвэрлэнэ
      setBusy(false);
    }
  }

  return (
    <Card className="p-6">
      <div className="flex items-center gap-3">
        <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-navy/[0.07] text-navy"><Icon name="key" /></span>
        <h2 className="text-[18px] font-bold text-navy">Нууц үг тань задарсан уу?</h2>
      </div>
      <p className="mt-3 text-text-2">Нууц үг тань энэ хөтчөөс гарахгүй. Зөвхөн хэшийн эхний 5 тэмдэгт илгээгдэнэ.</p>
      <form onSubmit={check} className="mt-4 flex flex-col gap-2 sm:flex-row">
        <input
          type="password"
          autoComplete="off"
          placeholder="Нууц үгээ оруулна уу"
          aria-label="Нууц үг"
          className={inputCls}
          value={pw}
          required
          disabled={busy}
          onChange={(e) => setPw(e.target.value)}
        />
        <Button type="submit" loading={busy}>Шалгах</Button>
      </form>
      <p className="mt-2 text-small text-text-2">Хаана ч хадгалагдахгүй · k-anonymity аргаар</p>

      {result && (
        <div className="mt-4 rounded-btn border border-border p-4" aria-live="polite">
          {result.kind === "clean" && (
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="good">Олдсонгүй</Badge>
              <span>Энэ нууц үг мэдэгдэж буй алдагдалд ороогүй байна.</span>
            </div>
          )}
          {result.kind === "pwned" && (
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="red">Задарсан</Badge>
                <span className="font-semibold num">Энэ нууц үгийг {result.count.toLocaleString("en-US")} удаа задарсан өгөгдлөөс олсон.</span>
              </div>
              <p className="mt-2">Энэ нууц үгийг ашигладаг бүх сайтдаа яг одоо солиорой.</p>
              {!loggedIn && (
                <p className="mt-2 text-small text-text-2">
                  Gmail-ээ холбосон бол энэ нууц үг таны аль бүртгэлд хамаатайг харуулна.{" "}
                  <Link href="#connect" className="font-semibold text-brand">Gmail холбох</Link>
                </p>
              )}
              {loggedIn && (
                <p className="mt-2 text-small text-text-2">
                  <Link href="/footprint" className="text-brand">Ул мөр</Link> дээр алдагдалд өртсөн бүртгэлүүдээ хараарай.
                </p>
              )}
            </div>
          )}
          {result.kind === "error" && <span>Одоогоор шалгах боломжгүй. Дараа дахин оролдоно уу.</span>}
        </div>
      )}
    </Card>
  );
}

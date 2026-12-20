"use client";
// FR-23 · BR-21, BR-22
// Нууц үг, бүтэн хэш, suffix, count — аль нь ч сервер рүү явахгүй, зөвхөн state-д.
// /api/password-check гэсэн endpoint БАЙХГҮЙ. Зөвхөн хэшийн эхний 5 тэмдэгт pwnedpasswords руу явна.
import { useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { Badge, Button, Card, inputCls } from "./ui";
import { Icon } from "./icons";
import { scorePassword, type StrengthResult } from "@/lib/passwordStrength";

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
  // Чанарыг бичих явцад шууд тооцно. Шалгасны дараа input цэвэрлэгддэг тул сүүлийн үнэлгээг (нууц үггүйгээр) хадгална.
  const live = useMemo(() => (pw ? scorePassword(pw) : null), [pw]);
  const [lastStrength, setLastStrength] = useState<StrengthResult | null>(null);
  const strength = live ?? lastStrength;

  async function check(e?: FormEvent) {
    e?.preventDefault();
    if (!pw || busy) return;
    setBusy(true);
    setResult(null);
    setLastStrength(scorePassword(pw));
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
        <h2 className="text-[18px] font-bold text-navy">Нууц үгээ шалгаарай</h2>
      </div>
      <p className="mt-3 text-text-2">Бичих явцад чанарыг нь шууд үнэлнэ. «Шалгах» дарвал алдагдалд орсон эсэхийг шалгана. Нууц үг тань энэ хөтчөөс гарахгүй.</p>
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
          onChange={(e) => { setPw(e.target.value); if (e.target.value) setResult(null); }}
        />
        <Button type="submit" loading={busy}>Шалгах</Button>
      </form>
      <p className="mt-2 text-small text-text-2">Хаана ч хадгалагдахгүй · Чанарыг хөтөч дотор тооцно · Алдагдлыг k-anonymity аргаар шалгана</p>

      {strength && <StrengthMeter s={strength} />}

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
                  <Link href="/footprint" className="text-brand">Сошиал бүртгэл</Link> хэсэгт алдагдалд өртсөн бүртгэлүүдээ хараарай.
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

const BAR = ["bg-risk-red", "bg-risk-red", "bg-risk-yellow", "bg-brand", "bg-brand"];
const TEXT = ["text-risk-red", "text-risk-red", "text-risk-yellow", "text-brand", "text-brand"];

/** Нууц үгийн чанарын хэмжүүр: 4 хэсэгтэй зурвас + шалгуурын жагсаалт + зөвлөмж */
function StrengthMeter({ s }: { s: StrengthResult }) {
  const filled = Math.max(1, s.score);
  return (
    <div className="mt-4 rounded-btn border border-border bg-bg/60 p-4" aria-live="polite">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <span className="text-small font-semibold text-navy">
          Нууц үгийн чанар: <span className={TEXT[s.score]}>{s.label}</span>
        </span>
        <span className="text-[12px] text-text-2">Ойролцоогоор {s.crackTime}-д тайлагдах боломжтой</span>
      </div>
      <div className="mt-2 grid grid-cols-4 gap-1.5" role="meter" aria-valuemin={0} aria-valuemax={4} aria-valuenow={s.score} aria-label={`Нууц үгийн чанар: ${s.label}`}>
        {[1, 2, 3, 4].map((i) => (
          <span key={i} className={`h-1.5 rounded-badge ${i <= filled ? BAR[s.score] : "bg-border"}`} />
        ))}
      </div>
      <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1 sm:grid-cols-3">
        {s.checks.map((c) => (
          <li key={c.key} className={`flex items-center gap-1.5 text-[12px] ${c.ok ? "text-text" : "text-text-2"}`}>
            {c.ok
              ? <Icon name="check" className="h-3.5 w-3.5 shrink-0 text-brand" strokeWidth={2.6} />
              : <span aria-hidden className="inline-block h-3.5 w-3.5 shrink-0 rounded-full border-[1.5px] border-text-2/50" />}
            <span>{c.label}</span>
          </li>
        ))}
      </ul>
      {s.tip && <p className="mt-3 border-t border-border pt-3 text-small text-text">{s.tip}</p>}
    </div>
  );
}

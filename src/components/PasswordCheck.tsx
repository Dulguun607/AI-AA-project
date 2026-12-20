"use client";
// FR-23 · BR-21, BR-22
// Нууц үг, бүтэн хэш, suffix, count — аль нь ч сервер рүү явахгүй, зөвхөн state-д.
// /api/password-check гэсэн endpoint БАЙХГҮЙ. Зөвхөн хэшийн эхний 5 тэмдэгт pwnedpasswords руу явна.
import { useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { Button, Card, inputCls } from "./ui";
import { Icon } from "./icons";
import { scorePassword, type AttackScenario, type StrengthResult } from "@/lib/passwordStrength";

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
      <p className="mt-3 text-text-2">Бичих явцад чанар болон хакер хэр удаан хугацаанд тайлж чадахыг шууд тооцно. «Шалгах» дарвал алдагдалд орсон эсэхийг шалгана. Нууц үг тань энэ хөтчөөс гарахгүй.</p>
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

      {result && <BreachResult result={result} loggedIn={loggedIn} />}

      {strength && <StrengthMeter s={strength} pwned={result?.kind === "pwned"} />}
    </Card>
  );
}

/** Алдагдлын шалгалтын үр дүн — хамгийн чухал мэдээлэл тул хамгийн дээр, тод харагдана */
function BreachResult({ result, loggedIn }: { result: Result; loggedIn: boolean }) {
  if (result.kind === "error") {
    return (
      <div className="mt-5 rounded-card border border-border bg-bg/60 p-4 text-small text-text-2" aria-live="polite">
        Алдагдлын санг одоогоор шалгах боломжгүй байна. Дараа дахин оролдоно уу.
      </div>
    );
  }
  if (result.kind === "clean") {
    return (
      <div className="mt-5 flex gap-3 rounded-card border-2 border-good/40 bg-good/[0.07] p-4" aria-live="polite">
        <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-good text-white">
          <Icon name="check" className="h-5 w-5" strokeWidth={2.6} />
        </span>
        <div>
          <p className="text-[16px] font-bold text-good">Алдагдсан нууц үгсийн санд олдсонгүй</p>
          <p className="mt-1 text-small text-text">
            Энэ нууц үг 900 сая гаруй задарсан нууц үгийн дунд байхгүй байна. Гэхдээ энэ нь тайлагдахгүй гэсэн үг биш. Доорх чанарын үнэлгээг хараарай.
          </p>
        </div>
      </div>
    );
  }
  const n = result.count;
  const spread = n >= 100_000 ? "Маш өргөн тархсан" : n >= 1_000 ? "Өргөн тархсан" : n >= 10 ? "Олон удаа алдагдсан" : "Алдагдсан";
  return (
    <div className="mt-5 overflow-hidden rounded-card border-2 border-risk-red bg-risk-red-bg" role="alert" aria-live="assertive">
      <div className="flex items-center gap-2 bg-risk-red px-4 py-2 text-[12px] font-bold uppercase tracking-[0.12em] text-white">
        <Icon name="alert" className="h-4 w-4" strokeWidth={2.4} />
        Анхааруулга · {spread}
      </div>
      <div className="p-4 sm:p-5">
        <div className="flex flex-wrap items-end gap-x-4 gap-y-1">
          <div>
            <p className="text-[20px] font-bold leading-tight text-risk-red sm:text-[22px]">Энэ нууц үг алдагдсан байна!</p>
            <p className="mt-1 text-small text-text">Хакеруудын гарт байгаа задарсан өгөгдлөөс олдсон тоо:</p>
          </div>
          <p className="num ml-auto text-[34px] font-bold leading-none text-risk-red sm:text-[40px]">
            {n.toLocaleString("en-US")}<span className="ml-1 text-[16px] font-semibold">удаа</span>
          </p>
        </div>
        <p className="mt-3 rounded-btn bg-surface/70 p-3 text-small text-text">
          <b>Яагаад аюултай вэ?</b> Хакерууд нууц үг таахдаа хамгийн түрүүнд алдагдсан нууц үгсийн жагсаалтыг туршдаг.
          Тиймээс энэ нууц үг хичнээн урт, нарийн харагдаж байсан ч <b className="text-risk-red">хэдхэн секундэд</b> тайлагдана.
        </p>
        <p className="mt-4 text-small font-bold text-navy">Яг одоо хийх 3 алхам</p>
        <ol className="mt-2 space-y-1.5 text-small text-text">
          <li className="flex gap-2"><Step n={1} />Энэ нууц үгийг ашигладаг <b>бүх</b> сайтад шууд солих</li>
          <li className="flex gap-2"><Step n={2} />Сайт бүрт өөр нууц үг ашиглах — нууц үгийн менежер тусална</li>
          <li className="flex gap-2"><Step n={3} />Чухал бүртгэлүүддээ хоёр шатлалт баталгаажуулалт (2FA) асаах</li>
        </ol>
        <p className="mt-4 border-t border-risk-red/20 pt-3 text-small text-text-2">
          {loggedIn ? (
            <><Link href="/footprint" className="font-semibold text-brand">Сошиал бүртгэл</Link> хэсэгт алдагдалд өртсөн бүртгэлүүдээ хараарай.</>
          ) : (
            <>Gmail-ээ холбовол алдагдалд өртсөн сайтуудаас та аль нь дээр бүртгэлтэйг харуулна.{" "}
              <Link href="#connect" className="font-semibold text-brand">Gmail холбох</Link></>
          )}
        </p>
      </div>
    </div>
  );
}

function Step({ n }: { n: number }) {
  return <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-risk-red text-[11px] font-bold text-white">{n}</span>;
}

const BAR = ["bg-risk-red", "bg-risk-red", "bg-risk-yellow", "bg-brand", "bg-brand"];
const TEXT = ["text-risk-red", "text-risk-red", "text-risk-yellow", "text-brand", "text-brand"];

const DAY = 86400;
const YEAR = 365 * DAY;
/** Хугацааны аюулын түвшин: 1 хоногоос бага — улаан, 1 жилээс бага — шар, түүнээс их — ногоон */
function timeTone(sec: number, pwned: boolean): { dot: string; text: string } {
  if (pwned || sec < DAY) return { dot: "bg-risk-red", text: "text-risk-red" };
  if (sec < YEAR) return { dot: "bg-risk-yellow", text: "text-risk-yellow" };
  return { dot: "bg-good", text: "text-good" };
}

/** Нууц үгийн чанарын хэмжүүр: оноо, тайлагдах хугацаа (4 халдлагын хувилбар), шалгуур, зөвлөмж */
function StrengthMeter({ s, pwned }: { s: StrengthResult; pwned: boolean }) {
  const score = pwned ? 0 : s.score;
  const label = pwned ? "Аюултай" : s.label;
  const filled = Math.max(1, score);
  const worst = timeTone(s.crackSeconds, pwned);
  return (
    <div className="mt-5 rounded-card border border-border bg-bg/60 p-4 sm:p-5" aria-live="polite">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-[12px] font-semibold uppercase tracking-[0.1em] text-text-2">Нууц үгийн чанар</p>
          <p className={`mt-0.5 text-[22px] font-bold leading-tight ${TEXT[score]}`}>{label}</p>
        </div>
        <div className="text-right">
          <p className="text-[12px] font-semibold uppercase tracking-[0.1em] text-text-2">Тайлагдах хугацаа</p>
          <p className="text-[11px] text-text-2">хамгийн муу тохиолдолд</p>
          <p className={`mt-0.5 text-[22px] font-bold leading-tight ${worst.text}`}>{pwned ? "Агшин зуур" : s.crackTime}</p>
        </div>
      </div>
      <div className="mt-3 grid grid-cols-4 gap-1.5" role="meter" aria-valuemin={0} aria-valuemax={4} aria-valuenow={score} aria-label={`Нууц үгийн чанар: ${label}`}>
        {[1, 2, 3, 4].map((i) => (
          <span key={i} className={`h-2 rounded-badge ${i <= filled ? BAR[score] : "bg-border"}`} />
        ))}
      </div>
      <div className="mt-3 flex flex-wrap gap-2 text-[12px]">
        <Stat label="Урт" value={`${s.length} тэмдэгт`} />
        <Stat label="Тэмдэгтийн сан" value={`${s.pool} төрөл`} />
        <Stat label="Энтропи" value={`≈${s.bits} бит`} />
      </div>

      <div className="mt-4">
        <p className="text-small font-bold text-navy">Хакер хэр удаан хугацаанд тайлах вэ?</p>
        {pwned && (
          <p className="mt-1 text-small font-semibold text-risk-red">
            Энэ нууц үг алдагдсан жагсаалтад байгаа тул доорх тооцоо хамаарахгүй — бүх тохиолдолд агшин зуур тайлагдана.
          </p>
        )}
        <ul className="mt-2 divide-y divide-border overflow-hidden rounded-btn border border-border bg-surface">
          {s.scenarios.map((a) => <ScenarioRow key={a.key} a={a} pwned={pwned} />)}
        </ul>
        <p className="mt-1.5 text-[11px] text-text-2">Дундаж хугацаа. Тооцоо нь хүч хэрэглэн таах (brute-force) аргад суурилсан ойролцоо утга.</p>
      </div>

      <ul className="mt-4 grid grid-cols-2 gap-x-4 gap-y-1">
        {s.checks.map((c) => (
          <li key={c.key} className={`flex items-center gap-1.5 text-[12px] ${c.ok ? "text-text" : "text-text-2"}`}>
            {c.ok
              ? <Icon name="check" className="h-3.5 w-3.5 shrink-0 text-brand" strokeWidth={2.6} />
              : <span aria-hidden className="inline-block h-3.5 w-3.5 shrink-0 rounded-full border-[1.5px] border-text-2/50" />}
            <span>{c.label}</span>
          </li>
        ))}
      </ul>
      {(pwned || s.tip) && (
        <p className="mt-3 border-t border-border pt-3 text-small text-text">
          {pwned ? "Алдагдсан нууц үгийг хэзээ ч дахин бүү ашигла. Огт шинэ, 12+ тэмдэгттэй нууц үг үүсгээрэй." : s.tip}
        </p>
      )}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-badge border border-border bg-surface px-2.5 py-1">
      <span className="text-text-2">{label}:</span>
      <span className="num font-semibold text-text">{value}</span>
    </span>
  );
}

function ScenarioRow({ a, pwned }: { a: AttackScenario; pwned: boolean }) {
  const t = timeTone(a.seconds, pwned);
  return (
    <li className="flex items-center gap-3 px-3 py-2.5">
      <span aria-hidden className={`h-2.5 w-2.5 shrink-0 rounded-full ${t.dot}`} />
      <div className="min-w-0 flex-1">
        <p className="text-small font-semibold text-text">{a.label}</p>
        <p className="text-[11px] leading-snug text-text-2">{a.desc}</p>
      </div>
      <span className={`num shrink-0 text-right text-small font-bold ${t.text} ${pwned ? "line-through decoration-2 opacity-70" : ""}`}>{a.time}</span>
    </li>
  );
}

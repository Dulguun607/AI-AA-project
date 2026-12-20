"use client";
import { Card, DarkPanel, Eyebrow } from "@/components/ui";
import { Icon } from "@/components/icons";
import type { Action, Grade, ScorePart, SecurityState } from "@/lib/security";

const GRADE_TEXT: Record<Grade, string> = { A: "Маш сайн", B: "Сайн", C: "Дунд", D: "Сул", F: "Маш сул" };
const GRADE_SUMMARY: Record<Grade, string> = {
  A: "Таны цахим хамгаалалт маш сайн түвшинд байна.",
  B: "Хамгаалалт сайн, хэдхэн цоорхой үлдсэн.",
  C: "Үндсэн хамгаалалт бий ч халдлагад өртөх эрсдэлтэй.",
  D: "Хэд хэдэн чухал хамгаалалт дутуу байна.",
  F: "Акаунтууд тань өндөр эрсдэлд байна — доорх алхмуудаас эхлээрэй.",
};

export function ScoreHero({ score, grade, potential, top, history }: {
  score: number; grade: Grade; potential: number; top: Action[]; history: SecurityState["history"];
}) {
  const steps = top.length;
  const prev = history.length >= 2 ? history[history.length - 2] : null;
  const delta = prev ? score - prev.s : null;
  return (
    <DarkPanel>
      <div className="flex h-full flex-col">
      <div className="flex items-center justify-between">
        <Eyebrow onDark>Нэгдсэн оноо</Eyebrow>
        <span className="rounded-badge bg-lime px-3 py-0.5 text-small font-bold text-navy">{grade} · {GRADE_TEXT[grade]}</span>
      </div>
      <div className="mt-4 flex items-end gap-3">
        <span className="num text-[64px] font-bold leading-none tracking-tight text-lime">{score}</span>
        <span className="num mb-2 text-[20px] font-semibold text-white/60">/100</span>
        {delta != null && delta !== 0 && (
          <span className={`num mb-2.5 rounded-badge px-2 py-0.5 text-[12px] font-bold ${delta > 0 ? "bg-lime/20 text-lime" : "bg-white/10 text-white/80"}`}
            title={`${prev!.d}-ны ${prev!.s} онооноос`}>
            {delta > 0 ? "▲" : "▼"} {Math.abs(delta)}
          </span>
        )}
      </div>
      <p className="mt-2 text-small text-white/80">{GRADE_SUMMARY[grade]}</p>
      <div className="mt-4 h-2.5 overflow-hidden rounded-badge bg-white/10" role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={score} aria-label="Аюулгүй байдлын оноо">
        <div className="h-full rounded-badge bg-lime transition-all duration-700" style={{ width: `${score}%` }} />
      </div>
      {steps > 0 && potential > score ? (
        <p className="mt-4 text-small text-white/80">
          Эхний <span className="font-semibold text-white">{steps} алхмыг</span> хийвэл оноо тань ойролцоогоор{" "}
          <span className="num font-bold text-lime">{potential}</span> болно.
        </p>
      ) : (
        <p className="mt-4 text-small text-white/80">Сайн байна! Сар бүр нэг удаа эргэж шалгаарай.</p>
      )}
      {steps > 0 && (
        <ol className="mt-4 space-y-2">
          {top.map((a, i) => (
            <li key={a.id}>
              <a href={a.href && !a.external ? a.href : "#plan"} className="flex items-center gap-3 rounded-[10px] bg-white/[0.06] px-3 py-2.5 hover:bg-white/[0.1]">
                <span className="num inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-[6px] bg-lime text-[12px] font-bold text-navy">{i + 1}</span>
                <span className="min-w-0 flex-1 truncate text-small font-semibold text-white">{a.title}</span>
                <span className="num text-[12px] font-bold text-lime">+{a.gain}</span>
              </a>
            </li>
          ))}
        </ol>
      )}
      {history.length >= 2 && <Sparkline history={history} />}
      </div>
    </DarkPanel>
  );
}

function Sparkline({ history }: { history: SecurityState["history"] }) {
  const pts = history.slice(-14);
  const w = 260, h = 44;
  const x = (i: number) => (pts.length === 1 ? w / 2 : (i / (pts.length - 1)) * w);
  const y = (s: number) => h - 4 - (s / 100) * (h - 8);
  const d = pts.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(p.s).toFixed(1)}`).join(" ");
  return (
    <div className="mt-auto pt-5">
      <div className="flex items-center justify-between text-[11px] text-white/50">
        <span>Онооны түүх</span>
        <span className="num">{pts[0].d.slice(5)} → {pts[pts.length - 1].d.slice(5)}</span>
      </div>
      <svg viewBox={`0 0 ${w} ${h}`} className="mt-1 h-11 w-full" preserveAspectRatio="none" aria-label="Онооны өөрчлөлт">
        <path d={d} fill="none" stroke="#8EE04F" strokeWidth={2} vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
        {pts.map((p, i) => <circle key={p.d} cx={x(i)} cy={y(p.s)} r={i === pts.length - 1 ? 3 : 1.8} fill="#8EE04F" />)}
      </svg>
    </div>
  );
}

export function Breakdown({ parts }: { parts: ScorePart[] }) {
  return (
    <Card className="p-6">
      <h2 className="text-[18px] font-bold text-navy">Оноо юунаас бүрдэж байна</h2>
      <ul className="mt-4 space-y-3.5">
        {parts.map((p) => {
          const pct = p.max ? p.got / p.max : 0;
          const tone = pct >= 0.75 ? "bg-brand" : pct >= 0.4 ? "bg-risk-yellow" : "bg-risk-red";
          return (
            <li key={p.key}>
              <a href={p.href} className="group block rounded-[8px] -mx-2 px-2 py-1 hover:bg-bg">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-small font-semibold text-navy">{p.label}</span>
                  <span className="num text-small font-bold text-navy">{p.got}<span className="font-normal text-text-2">/{p.max}</span></span>
                </div>
                <div className="mt-1.5 h-1.5 overflow-hidden rounded-badge bg-border">
                  <div className={`h-full rounded-badge ${tone} transition-all duration-500`} style={{ width: `${Math.max(pct * 100, 2)}%` }} />
                </div>
                <div className="mt-1 flex items-center justify-between text-[12px] text-text-2">
                  <span className="num">{p.note}</span>
                  {pct < 1 && <Icon name="arrow" className="h-3.5 w-3.5 opacity-0 transition-opacity group-hover:opacity-100" />}
                </div>
              </a>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

const NAV = [
  { href: "#plan", label: "Төлөвлөгөө" },
  { href: "#twofa", label: "2FA" },
  { href: "#habits", label: "Дадал" },
  { href: "#linkcheck", label: "Холбоос шалгах" },
  { href: "#phishing", label: "Фишинг тест" },
  { href: "#emergency", label: "Яаралтай тусламж" },
];
export function SectionNav() {
  return (
    <nav aria-label="Хэсгүүд" className="-mx-1 mb-6 flex gap-2 overflow-x-auto px-1 pb-1">
      {NAV.map((n) => (
        <a key={n.href} href={n.href}
          className={`inline-flex h-9 shrink-0 items-center rounded-badge border-[1.5px] px-3.5 text-small font-semibold transition-colors ${n.href === "#emergency" ? "border-risk-red/30 bg-risk-red-bg text-risk-red hover:border-risk-red/60" : "border-[#C3CDE3] bg-surface text-navy hover:border-navy/60"}`}>
          {n.label}
        </a>
      ))}
    </nav>
  );
}

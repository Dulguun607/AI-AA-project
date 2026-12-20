"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useShellStatus } from "@/components/shellStatus";
import { Badge, Button, Card, DarkPanel, Eyebrow, PageHeader, Skeleton } from "@/components/ui";
import { Icon } from "@/components/icons";
import type { FootprintResponse } from "@/lib/types";
import {
  EMPTY_STATE, QUIZ, TWOFA, buildActions, computeScore, exposure, storageKey,
  type Action, type SecurityState, type TwoFaAnswer,
} from "@/lib/security";

// «Аюулгүй байдал» — нэгдсэн оноо, задарсан мэдээлэл, үйлдлийн төлөвлөгөө, 2FA, фишинг тест.
// Хэрэглэгчийн хариулт зөвхөн энэ хөтчид (localStorage) хадгалагдана — сервер рүү явахгүй.
export default function SecurityPage() {
  const { status } = useShellStatus();
  const [fp, setFp] = useState<FootprintResponse | null>(null);
  const [fpError, setFpError] = useState(false);
  const [state, setState] = useState<SecurityState | null>(null);

  useEffect(() => {
    fetch("/api/footprint", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then(setFp)
      .catch(() => setFpError(true));
  }, []);

  const key = storageKey(status?.email);
  useEffect(() => {
    if (!status?.loggedIn) return;
    try {
      const raw = localStorage.getItem(key);
      setState(raw ? { ...EMPTY_STATE, ...JSON.parse(raw) } : EMPTY_STATE);
    } catch {
      setState(EMPTY_STATE);
    }
  }, [key, status?.loggedIn]);

  const update = useCallback((fn: (s: SecurityState) => SecurityState) => {
    setState((prev) => {
      const next = fn(prev ?? EMPTY_STATE);
      try { localStorage.setItem(key, JSON.stringify(next)); } catch { /* хадгалах боломжгүй бол санах ойд үлдээнэ */ }
      return next;
    });
  }, [key]);

  const ready = state && (fp || fpError);
  const score = useMemo(() => (state ? computeScore(fp, state) : null), [fp, state]);
  const actions = useMemo(() => (state ? buildActions(fp, state) : []), [fp, state]);

  if (!ready || !score || !state) return <SecuritySkeleton />;

  const top3 = actions.slice(0, 3);
  const potential = Math.min(100, score.score + top3.reduce((a, x) => a + x.gain, 0));

  return (
    <div>
      <PageHeader eyebrow="Хамгаалалт" title="Аюулгүй байдал"
        description="Таны цахим аюулгүй байдлын ойролцоо үнэлгээ ба түүнийг сайжруулах алхмууд." />

      <div className="grid items-stretch gap-6 lg:grid-cols-[1fr_1.15fr]">
        <ScoreHero score={score.score} grade={score.grade} potential={potential} steps={top3.length} />
        <Breakdown parts={score.parts} />
      </div>

      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[1.4fr_1fr]">
        <ActionPlan actions={actions} state={state} fp={fp} update={update} />
        <Exposure fp={fp} />
      </div>

      <TwoFaCard state={state} update={update} />
      <PhishingQuiz best={state.quizBest} onFinish={(n) => update((s) => ({ ...s, quizBest: Math.max(n, s.quizBest ?? 0) }))} />

      <p className="mt-6 text-small text-text-2">
        Оноо нь таны имэйлээс илэрсэн мэдээлэл ба таны хариулт дээр тулгуурласан ойролцоо үнэлгээ. 2FA-ийн хариулт, хийсэн алхам, тестийн оноо зөвхөн энэ хөтчид хадгалагдана.
      </p>
    </div>
  );
}

// ── Оноо ───────────────────────────────────────────────────────────────
const GRADE_TEXT: Record<string, string> = { A: "Маш сайн", B: "Сайн", C: "Дунд", D: "Сул", F: "Маш сул" };

function ScoreHero({ score, grade, potential, steps }: { score: number; grade: string; potential: number; steps: number }) {
  return (
    <DarkPanel>
      <div className="flex items-center justify-between">
        <Eyebrow onDark>Нэгдсэн оноо</Eyebrow>
        <span className="rounded-badge bg-lime px-3 py-0.5 text-small font-bold text-navy">{grade} · {GRADE_TEXT[grade]}</span>
      </div>
      <div className="mt-4 flex items-end gap-2">
        <span className="num text-[64px] font-bold leading-none tracking-tight text-lime">{score}</span>
        <span className="num mb-2 text-[20px] font-semibold text-white/60">/100</span>
      </div>
      <div className="mt-5 h-2.5 overflow-hidden rounded-badge bg-white/10" role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={score} aria-label="Аюулгүй байдлын оноо">
        <div className="h-full rounded-badge bg-lime transition-all duration-700" style={{ width: `${score}%` }} />
      </div>
      {steps > 0 && potential > score ? (
        <p className="mt-5 text-small text-white/80">
          Доорх эхний <span className="font-semibold text-white">{steps} алхмыг</span> хийвэл оноо тань ойролцоогоор{" "}
          <span className="num font-bold text-lime">{potential}</span> болно.
        </p>
      ) : (
        <p className="mt-5 text-small text-white/80">Сайн байна! Сар бүр нэг удаа эргэж шалгаарай.</p>
      )}
    </DarkPanel>
  );
}

function Breakdown({ parts }: { parts: { key: string; label: string; got: number; max: number; note: string }[] }) {
  return (
    <Card className="p-6">
      <h2 className="text-[18px] font-bold text-navy">Оноо юунаас бүрдэж байна</h2>
      <ul className="mt-4 space-y-4">
        {parts.map((p) => {
          const pct = p.max ? p.got / p.max : 0;
          const tone = pct >= 0.75 ? "bg-brand" : pct >= 0.4 ? "bg-risk-yellow" : "bg-risk-red";
          return (
            <li key={p.key}>
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-small font-semibold text-navy">{p.label}</span>
                <span className="num text-small font-bold text-navy">{p.got}<span className="font-normal text-text-2">/{p.max}</span></span>
              </div>
              <div className="mt-1.5 h-1.5 overflow-hidden rounded-badge bg-border">
                <div className={`h-full rounded-badge ${tone}`} style={{ width: `${Math.max(pct * 100, 2)}%` }} />
              </div>
              <div className="num mt-1 text-[12px] text-text-2">{p.note}</div>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

// ── Үйлдлийн төлөвлөгөө ───────────────────────────────────────────────
function ActionPlan({ actions, state, fp, update }: { actions: Action[]; state: SecurityState; fp: FootprintResponse | null; update: (fn: (s: SecurityState) => SecurityState) => void }) {
  const [showAll, setShowAll] = useState(false);
  const open = actions.filter((a) => !state.done[a.id]);
  const doneIds = Object.keys(state.done);
  const twofaYes = TWOFA.filter((t) => state.twofa[t.key] === "yes").length;
  const doneCount = doneIds.length + twofaYes + (state.quizBest != null ? 1 : 0);
  const total = open.length + doneCount;
  const shown = showAll ? open : open.slice(0, 6);
  const nameOf = (id: string) => {
    const [kind, rest] = [id.split(":")[0], id.slice(id.indexOf(":") + 1)];
    if (kind === "breach") return fp?.risks.find((r) => r.id === rest)?.serviceName ?? "Бүртгэл";
    return fp?.forgotten.find((f) => f.id === rest)?.serviceName ?? "Бүртгэл";
  };

  const markDone = (a: Action) => {
    if (a.kind === "twofa" && a.twofaKey) update((s) => ({ ...s, twofa: { ...s.twofa, [a.twofaKey!]: "yes" } }));
    else update((s) => ({ ...s, done: { ...s.done, [a.id]: true } }));
  };
  const undo = (id: string) => update((s) => { const d = { ...s.done }; delete d[id]; return { ...s, done: d }; });

  return (
    <Card className="overflow-hidden">
      <div className="border-b border-border px-5 py-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-[18px] font-bold text-navy">Үйлдлийн төлөвлөгөө</h2>
          <span className="num text-small text-text-2">{doneCount}/{total} хийгдсэн</span>
        </div>
        <div className="mt-2 h-1.5 overflow-hidden rounded-badge bg-border">
          <div className="h-full rounded-badge bg-brand transition-all" style={{ width: `${total ? (doneCount / total) * 100 : 100}%` }} />
        </div>
      </div>

      {open.length === 0 ? (
        <div className="px-5 py-8 text-center">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-brand/10 text-brand"><Icon name="check" strokeWidth={2.4} /></div>
          <p className="mt-3 font-semibold text-navy">Бүх алхмыг хийж дууслаа</p>
        </div>
      ) : (
        <ol className="divide-y divide-border">
          {shown.map((a, i) => (
            <li key={a.id} className="flex flex-wrap items-center gap-3 px-5 py-3.5">
              <span className={`num inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-[8px] text-small font-bold ${i < 3 ? "bg-navy text-lime" : "bg-navy/[0.06] text-navy"}`}>{i + 1}</span>
              <div className="min-w-[160px] flex-1">
                <div className="font-semibold text-navy">{a.title}</div>
                <div className="text-[12px] text-text-2">{a.sub}</div>
              </div>
              <span className="num text-[12px] font-bold text-brand">+{a.gain}</span>
              <div className="flex gap-2">
                {a.href && (a.external
                  ? <a href={a.href} target="_blank" rel="noopener noreferrer" className="inline-flex h-9 items-center rounded-btn border-[1.5px] border-[#C3CDE3] bg-surface px-3 text-small font-semibold text-navy hover:border-navy/60">Нээх</a>
                  : <a href={a.href} className="inline-flex h-9 items-center rounded-btn border-[1.5px] border-[#C3CDE3] bg-surface px-3 text-small font-semibold text-navy hover:border-navy/60">Очих</a>)}
                {(a.kind === "breach" || a.kind === "forgotten" || (a.kind === "twofa" && a.twofaKey)) && (
                  <button onClick={() => markDone(a)} className="inline-flex h-9 items-center gap-1.5 rounded-btn bg-brand px-3 text-small font-semibold text-white hover:bg-brand-hover">
                    <Icon name="check" className="h-4 w-4" strokeWidth={2.4} />Хийсэн
                  </button>
                )}
              </div>
            </li>
          ))}
        </ol>
      )}
      {open.length > 6 && (
        <div className="border-t border-border px-5 py-3 text-center">
          <button className="text-small font-semibold text-brand" onClick={() => setShowAll((v) => !v)}>{showAll ? "Хураах" : `Бүгдийг харах (${open.length})`}</button>
        </div>
      )}
      {doneIds.length > 0 && (
        <details className="border-t border-border bg-bg/60 px-5 py-3">
          <summary className="cursor-pointer text-small font-semibold text-text-2">Хийсэн алхмууд ({doneIds.length})</summary>
          <ul className="mt-2 space-y-1">
            {doneIds.map((id) => (
              <li key={id} className="flex items-center justify-between gap-2 text-small">
                <span className="text-text-2 line-through">{nameOf(id)}{id.startsWith("forgotten") ? " — устгасан" : " — шийдсэн"}</span>
                <button className="text-[12px] font-semibold text-brand" onClick={() => undo(id)}>Буцаах</button>
              </li>
            ))}
          </ul>
        </details>
      )}
    </Card>
  );
}

// ── Задарсан мэдээлэл ─────────────────────────────────────────────────
function Exposure({ fp }: { fp: FootprintResponse | null }) {
  if (!fp || fp.breachCatalog !== "ok") {
    return (
      <Card className="p-6">
        <h2 className="text-[18px] font-bold text-navy">Ямар мэдээлэл тань задарсан бэ</h2>
        <p className="mt-2 text-small text-text-2">Алдагдлын мэдээллийн санг одоогоор ачаалж чадсангүй. Дараа дахин оролдоно уу.</p>
      </Card>
    );
  }
  const rows = exposure(fp);
  return (
    <Card className="p-6">
      <h2 className="text-[18px] font-bold text-navy">Ямар мэдээлэл тань задарсан бэ</h2>
      {rows.length === 0 ? (
        <p className="mt-2 text-small text-text-2">Таны бүртгэлүүд мэдэгдэж буй алдагдалд ороогүй байна.</p>
      ) : (
        <>
          <p className="mt-1 text-small text-text-2">Таны бүртгэлүүдийн алдагдлаас нэгтгэв.</p>
          <ul className="mt-4 space-y-3">
            {rows.slice(0, 7).map((r) => (
              <li key={r.label}>
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2 text-small font-semibold text-navy">
                    {r.label}
                    {r.critical && <Badge tone="red">Ноцтой</Badge>}
                  </span>
                  <span className="num text-small font-bold text-navy">{r.count} удаа</span>
                </div>
                {r.advice && <p className="mt-0.5 text-[12px] text-text-2">{r.advice}</p>}
              </li>
            ))}
          </ul>
          <Link href="/footprint" className="mt-5 inline-flex items-center gap-1.5 text-small font-semibold text-brand">Бүртгэл бүрээр харах <Icon name="arrow" className="h-4 w-4" /></Link>
        </>
      )}
    </Card>
  );
}

// ── 2FA ────────────────────────────────────────────────────────────────
const OPTS: { v: TwoFaAnswer; label: string }[] = [
  { v: "yes", label: "Тийм" },
  { v: "no", label: "Үгүй" },
  { v: "na", label: "Ашигладаггүй" },
];

function TwoFaCard({ state, update }: { state: SecurityState; update: (fn: (s: SecurityState) => SecurityState) => void }) {
  return (
    <section id="twofa" className="mt-10 scroll-mt-24">
      <Eyebrow>Хоёр шатлалт баталгаажуулалт (2FA)</Eyebrow>
      <h2 className="mt-1 text-[22px] font-bold text-navy">Чухал акаунтууддаа 2FA идэвхжүүлсэн үү?</h2>
      <p className="mt-1 max-w-[70ch] text-small text-text-2">Нууц үг тань алдагдсан ч 2FA асаалттай бол нэвтрэхэд утсан дээрх код шаардана. Халдлагын ихэнхийг энэ ганц алхам зогсооно.</p>
      <Card className="mt-4 divide-y divide-border">
        {TWOFA.map((t) => {
          const a = state.twofa[t.key];
          return (
            <div key={t.key} className="flex flex-wrap items-center gap-3 px-5 py-3.5">
              <div className="min-w-[200px] flex-1">
                <div className="font-semibold text-navy">{t.name}</div>
                <div className="text-[12px] text-text-2">{t.hint}</div>
              </div>
              {a === "no" && t.url && (
                <a href={t.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-small font-semibold text-brand">Идэвхжүүлэх <Icon name="arrow" className="h-4 w-4" /></a>
              )}
              <div role="radiogroup" aria-label={`${t.name} 2FA`} className="inline-flex rounded-btn border-[1.5px] border-[#C3CDE3] bg-surface p-0.5">
                {OPTS.map((o) => {
                  const on = a === o.v;
                  const onCls = o.v === "yes" ? "bg-brand text-white" : o.v === "no" ? "bg-risk-yellow-bg text-risk-yellow" : "bg-navy/[0.08] text-navy";
                  return (
                    <button key={o.v} role="radio" aria-checked={on}
                      onClick={() => update((s) => ({ ...s, twofa: { ...s.twofa, [t.key]: o.v } }))}
                      className={`h-8 rounded-[8px] px-3 text-small font-semibold transition-colors ${on ? onCls : "text-text-2 hover:text-navy"}`}>
                      {o.label}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </Card>
    </section>
  );
}

// ── Фишинг тест ───────────────────────────────────────────────────────
function PhishingQuiz({ best, onFinish }: { best: number | null; onFinish: (correct: number) => void }) {
  const [i, setI] = useState<number | null>(null); // null = эхлээгүй
  const [answer, setAnswer] = useState<boolean | null>(null);
  const [correct, setCorrect] = useState(0);
  const finished = i != null && i >= QUIZ.length;
  const q = i != null && !finished ? QUIZ[i] : null;

  const start = () => { setI(0); setAnswer(null); setCorrect(0); };
  const choose = (phishing: boolean) => {
    if (!q || answer != null) return;
    setAnswer(phishing);
    if (phishing === q.phishing) setCorrect((c) => c + 1);
  };
  const next = () => {
    if (i == null) return;
    const n = i + 1;
    setI(n);
    setAnswer(null);
    if (n >= QUIZ.length) onFinish(correct);
  };

  return (
    <section id="phishing" className="mt-10 scroll-mt-24">
      <Eyebrow>Фишинг таних тест</Eyebrow>
      <h2 className="mt-1 text-[22px] font-bold text-navy">Жинхэнэ үү, луйвар уу?</h2>
      <p className="mt-1 max-w-[70ch] text-small text-text-2">Зохиомол {QUIZ.length} жишээ имэйл. Бодит халдлагын ихэнх нь яг ийм имэйлээр эхэлдэг.</p>

      <Card className="mt-4 p-6">
        {i == null ? (
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="font-semibold text-navy">{best == null ? "Тест өгөөгүй байна" : `Таны хамгийн сайн үр дүн: ${best}/${QUIZ.length}`}</div>
              <div className="text-small text-text-2">Ойролцоогоор 2 минут</div>
            </div>
            <Button onClick={start}>{best == null ? "Тест эхлүүлэх" : "Дахин өгөх"}</Button>
          </div>
        ) : finished ? (
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="num text-[28px] font-bold text-navy">{correct}/{QUIZ.length} зөв</div>
              <div className="text-small text-text-2">
                {correct === QUIZ.length ? "Гайхалтай! Та фишинг имэйлийг сайн таньж байна." : correct >= 4 ? "Сайн байна. Алдсан жишээнүүдийн тайлбарыг дахин хараарай." : "Илгээгчийн хаяг, яаруулсан үг, холбоосыг үргэлж шалгаж байгаарай."}
              </div>
            </div>
            <Button variant="secondary" onClick={start}>Дахин өгөх</Button>
          </div>
        ) : q && (
          <div>
            <div className="flex items-center justify-between text-small">
              <span className="num font-semibold text-text-2">Асуулт {i + 1}/{QUIZ.length}</span>
              <span className="num text-text-2">{correct} зөв</span>
            </div>
            {/* Жишээ имэйл */}
            <div className="mt-3 overflow-hidden rounded-btn border border-border">
              <div className="border-b border-border bg-bg/70 px-4 py-3">
                <div className="text-small"><span className="text-text-2">Хэнээс: </span><span className="font-semibold text-navy">{q.fromName}</span> <span className="text-text-2">&lt;{q.fromAddr}&gt;</span></div>
                <div className="mt-0.5 text-small"><span className="text-text-2">Гарчиг: </span><span className="font-semibold text-navy">{q.subject}</span></div>
              </div>
              <div className="px-4 py-4 text-text">
                <p>{q.body}</p>
                {q.link && <p className="mt-2 break-all text-small text-brand underline">{q.link}</p>}
              </div>
            </div>

            {answer == null ? (
              <div className="mt-4 flex flex-wrap gap-2">
                <Button variant="secondary" onClick={() => choose(false)}><Icon name="check" className="h-4 w-4" strokeWidth={2.4} />Жинхэнэ</Button>
                <Button variant="secondary" onClick={() => choose(true)}><Icon name="shield" className="h-4 w-4" />Фишинг (луйвар)</Button>
              </div>
            ) : (
              <div className={`mt-4 rounded-btn border p-4 ${answer === q.phishing ? "border-brand/25 bg-brand/[0.07]" : "border-risk-yellow/30 bg-risk-yellow-bg"}`} aria-live="polite">
                <div className="font-semibold text-navy">
                  {answer === q.phishing ? "Зөв! " : "Буруу. "}
                  Энэ бол {q.phishing ? "фишинг (луйвар)" : "жинхэнэ"} имэйл.
                </div>
                <p className="mt-1 text-small text-text">{q.why}</p>
                <ul className="mt-2 flex flex-wrap gap-1.5">
                  {q.flags.map((f) => <li key={f}><Badge tone={q.phishing ? "yellow" : "good"}>{f}</Badge></li>)}
                </ul>
                <div className="mt-4">
                  <Button onClick={next}>{i + 1 < QUIZ.length ? "Дараагийн асуулт" : "Үр дүн харах"} <Icon name="arrow" className="h-4 w-4" /></Button>
                </div>
              </div>
            )}
          </div>
        )}
      </Card>
    </section>
  );
}

function SecuritySkeleton() {
  return (
    <div>
      <Skeleton className="h-4 w-28" /><Skeleton className="mt-3 h-10 w-64" /><Skeleton className="mb-8 mt-3 h-5 w-96 max-w-full" />
      <div className="grid gap-6 lg:grid-cols-2"><Skeleton className="h-[240px]" /><Skeleton className="h-[240px]" /></div>
      <div className="mt-6 grid gap-6 lg:grid-cols-[1.4fr_1fr]"><Skeleton className="h-[320px]" /><Skeleton className="h-[320px]" /></div>
    </div>
  );
}

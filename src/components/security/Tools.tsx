"use client";
import { useMemo, useState } from "react";
import { Badge, Button, Card, inputCls } from "@/components/ui";
import { Icon } from "@/components/icons";
import { LINK_EXAMPLES, checkLink, type LinkReport } from "@/lib/linkCheck";
import { PLAYBOOKS, QUIZ } from "@/lib/security";
import type { Channel, QuizItem } from "@/lib/securityContent";
import { SectionHead } from "./Segmented";

// ── Холбоос шалгагч ───────────────────────────────────────────────────
const VERDICT: Record<LinkReport["verdict"], { title: string; cls: string; icon: "alert" | "check" | "x" }> = {
  danger: { title: "Аюултай байх магадлал өндөр — бүү нээгээрэй", cls: "border-risk-red/30 bg-risk-red-bg text-risk-red", icon: "x" },
  warn: { title: "Сэжигтэй шинж илэрлээ — болгоомжтой", cls: "border-risk-yellow/30 bg-risk-yellow-bg text-risk-yellow", icon: "alert" },
  ok: { title: "Тодорхой эрсдэл илрээгүй", cls: "border-brand/25 bg-brand/[0.07] text-brand", icon: "check" },
  invalid: { title: "Хаяг танигдсангүй", cls: "border-border bg-bg text-text-2", icon: "alert" },
};
const DOT: Record<string, string> = { danger: "bg-risk-red", warn: "bg-risk-yellow", ok: "bg-brand", info: "bg-navy/30" };

export function LinkChecker() {
  const [value, setValue] = useState("");
  const [checked, setChecked] = useState<string | null>(null);
  const report = useMemo(() => (checked ? checkLink(checked) : null), [checked]);
  const run = (v: string) => { setValue(v); setChecked(v.trim() || null); };

  return (
    <section className="mt-12">
      <SectionHead id="linkcheck" eyebrow="Хэрэгсэл" title="Сэжигтэй холбоос шалгах"
        description="Мессеж, имэйлээр ирсэн холбоосыг дарахаасаа өмнө энд хуулж шалгаарай. Холбоосыг нээхгүй, хаашаа ч илгээхгүй — шалгалт таны хөтөч дотор хийгдэнэ." />
      <Card className="mt-4 p-6">
        <form className="flex flex-wrap gap-2" onSubmit={(e) => { e.preventDefault(); run(value); }}>
          <div className="relative min-w-[240px] flex-1">
            <Icon name="link" className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-text-2" />
            <input value={value} onChange={(e) => { setValue(e.target.value); if (checked) setChecked(null); }}
              placeholder="https://..." aria-label="Шалгах холбоос" spellCheck={false} autoComplete="off"
              className={`${inputCls} pl-10 font-mono text-small`} />
          </div>
          <Button type="submit" disabled={!value.trim()}>Шалгах</Button>
        </form>
        <div className="mt-3 flex flex-wrap items-center gap-1.5 text-[12px] text-text-2">
          <span>Жишээ:</span>
          {LINK_EXAMPLES.map((ex) => (
            <button key={ex} type="button" onClick={() => run(ex)}
              className="max-w-[260px] truncate rounded-badge border border-border bg-bg px-2.5 py-1 font-mono text-[11px] text-navy hover:border-navy/40">
              {ex.replace(/^https?:\/\//, "")}
            </button>
          ))}
        </div>

        {report && (
          <div className={`mt-5 rounded-btn border p-4 ${VERDICT[report.verdict].cls}`} aria-live="polite">
            <div className="flex items-center gap-2 font-bold">
              <Icon name={VERDICT[report.verdict].icon} className="h-5 w-5" strokeWidth={2.4} />
              {VERDICT[report.verdict].title}
            </div>
            {report.host && <div className="mt-1 text-small text-text">Жинхэнэ очих газар: <span className="break-all font-mono font-semibold text-navy">{report.host}</span></div>}
            {report.findings.length > 0 && (
              <ul className="mt-3 space-y-1.5">
                {report.findings.map((f, i) => (
                  <li key={i} className="flex items-start gap-2 text-small text-text">
                    <span className={`mt-[7px] h-2 w-2 shrink-0 rounded-full ${DOT[f.level]}`} />{f.text}
                  </li>
                ))}
              </ul>
            )}
            {report.verdict === "ok" && (
              <p className="mt-3 text-[12px] text-text-2">Анхаар: энэ нь 100% баталгаа биш. Танихгүй хүнээс ирсэн холбоосонд нууц үг, картын мэдээлэл бүү оруулаарай.</p>
            )}
          </div>
        )}
      </Card>
    </section>
  );
}

// ── Фишинг тест ───────────────────────────────────────────────────────
const CHANNEL: Record<Channel, { label: string; icon: "mail" | "phone" | "chat" }> = {
  email: { label: "Имэйл", icon: "mail" },
  sms: { label: "SMS", icon: "phone" },
  chat: { label: "Мессенжер", icon: "chat" },
};

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function PhishingQuiz({ best, onFinish }: { best: number | null; onFinish: (correct: number) => void }) {
  const [order, setOrder] = useState<QuizItem[] | null>(null);
  const [i, setI] = useState(0);
  const [answer, setAnswer] = useState<boolean | null>(null);
  const [answers, setAnswers] = useState<{ q: QuizItem; ok: boolean }[]>([]);
  const finished = order != null && i >= order.length;
  const q = order && !finished ? order[i] : null;
  const correct = answers.filter((a) => a.ok).length;

  const start = () => { setOrder(shuffle(QUIZ)); setI(0); setAnswer(null); setAnswers([]); };
  const choose = (phishing: boolean) => {
    if (!q || answer != null) return;
    setAnswer(phishing);
    setAnswers((a) => [...a, { q, ok: phishing === q.phishing }]);
  };
  const next = () => {
    if (!order) return;
    const n = i + 1;
    setI(n);
    setAnswer(null);
    if (n >= order.length) onFinish(answers.filter((a) => a.ok).length);
  };

  return (
    <section className="mt-12">
      <SectionHead id="phishing" eyebrow="Фишинг таних тест" title="Жинхэнэ үү, луйвар уу?"
        description={`Имэйл, SMS, мессенжерээр ирдэг ${QUIZ.length} зохиомол жишээ. Бодит халдлагын ихэнх нь яг ийм мессежээр эхэлдэг.`} />
      <Card className="mt-4 p-6">
        {order == null ? (
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-[12px] bg-navy text-lime"><Icon name="mail" /></div>
              <div>
                <div className="font-semibold text-navy">{best == null ? "Тест өгөөгүй байна" : `Таны хамгийн сайн үр дүн: ${best}/${QUIZ.length}`}</div>
                <div className="text-small text-text-2">Ойролцоогоор 3 минут · асуултын дараалал бүр өөр</div>
              </div>
            </div>
            <Button onClick={start}>{best == null ? "Тест эхлүүлэх" : "Дахин өгөх"}</Button>
          </div>
        ) : finished ? (
          <QuizResult answers={answers} onRestart={start} />
        ) : q && (
          <div>
            <div className="flex items-center justify-between text-small">
              <span className="num font-semibold text-text-2">Асуулт {i + 1}/{order.length}</span>
              <span className="num text-text-2">{correct} зөв</span>
            </div>
            <div className="mt-2 h-1 overflow-hidden rounded-badge bg-border">
              <div className="h-full bg-navy transition-all" style={{ width: `${(i / order.length) * 100}%` }} />
            </div>
            <MessageView q={q} />

            {answer == null ? (
              <div className="mt-4 flex flex-wrap gap-2">
                <Button variant="secondary" onClick={() => choose(false)}><Icon name="check" className="h-4 w-4" strokeWidth={2.4} />Жинхэнэ</Button>
                <Button variant="secondary" onClick={() => choose(true)}><Icon name="alert" className="h-4 w-4" />Фишинг (луйвар)</Button>
              </div>
            ) : (
              <div className={`mt-4 rounded-btn border p-4 ${answer === q.phishing ? "border-brand/25 bg-brand/[0.07]" : "border-risk-yellow/30 bg-risk-yellow-bg"}`} aria-live="polite">
                <div className="font-semibold text-navy">
                  {answer === q.phishing ? "Зөв! " : "Буруу. "}
                  Энэ бол {q.phishing ? "фишинг (луйвар)" : "жинхэнэ"} мессеж.
                </div>
                <p className="mt-1 text-small text-text">{q.why}</p>
                <ul className="mt-2 flex flex-wrap gap-1.5">
                  {q.flags.map((f) => <li key={f}><Badge tone={q.phishing ? "yellow" : "good"}>{f}</Badge></li>)}
                </ul>
                <div className="mt-4">
                  <Button onClick={next}>{i + 1 < order.length ? "Дараагийн асуулт" : "Үр дүн харах"} <Icon name="arrow" className="h-4 w-4" /></Button>
                </div>
              </div>
            )}
          </div>
        )}
      </Card>
    </section>
  );
}

function MessageView({ q }: { q: QuizItem }) {
  const ch = CHANNEL[q.channel];
  if (q.channel === "email") {
    return (
      <div className="mt-4 overflow-hidden rounded-btn border border-border">
        <div className="border-b border-border bg-bg/70 px-4 py-3">
          <div className="mb-1.5 inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-text-2"><Icon name={ch.icon} className="h-3.5 w-3.5" />{ch.label}</div>
          <div className="text-small"><span className="text-text-2">Хэнээс: </span><span className="font-semibold text-navy">{q.fromName}</span> <span className="break-all text-text-2">&lt;{q.fromAddr}&gt;</span></div>
          {q.subject && <div className="mt-0.5 text-small"><span className="text-text-2">Гарчиг: </span><span className="font-semibold text-navy">{q.subject}</span></div>}
        </div>
        <div className="px-4 py-4 text-text">
          <p>{q.body}</p>
          {q.link && <p className="mt-2 break-all text-small text-brand underline">{q.link}</p>}
        </div>
      </div>
    );
  }
  return (
    <div className="mt-4 rounded-btn border border-border bg-bg/70 p-4">
      <div className="flex items-center gap-2">
        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-navy/10 text-navy"><Icon name={ch.icon} className="h-4 w-4" /></span>
        <div>
          <div className="text-small font-semibold text-navy">{q.fromName}</div>
          <div className="text-[11px] text-text-2">{ch.label} · {q.fromAddr}</div>
        </div>
      </div>
      <div className="mt-3 max-w-[520px] rounded-[16px] rounded-tl-[4px] bg-surface px-4 py-3 text-text shadow-card">
        {q.body}
        {q.link && <div className="mt-1 break-all text-small text-brand underline">{q.link}</div>}
      </div>
    </div>
  );
}

function QuizResult({ answers, onRestart }: { answers: { q: QuizItem; ok: boolean }[]; onRestart: () => void }) {
  const correct = answers.filter((a) => a.ok).length;
  const missed = answers.filter((a) => !a.ok);
  const total = answers.length;
  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="num text-[28px] font-bold text-navy">{correct}/{total} зөв</div>
          <div className="text-small text-text-2">
            {correct === total ? "Гайхалтай! Та луйврын мессежийг сайн таньж байна." : correct >= total - 2 ? "Сайн байна. Алдсан жишээнүүдээ доороос дахин хараарай." : "Илгээгчийн хаяг, яаруулсан үг, мөнгө гуйсан эсэхийг үргэлж шалгаж байгаарай."}
          </div>
        </div>
        <Button variant="secondary" onClick={onRestart}>Дахин өгөх</Button>
      </div>
      {missed.length > 0 && (
        <div className="mt-5 border-t border-border pt-4">
          <div className="text-small font-semibold text-navy">Алдсан асуултууд</div>
          <ul className="mt-2 space-y-3">
            {missed.map(({ q }) => (
              <li key={q.id} className="rounded-btn bg-bg p-3">
                <div className="text-small font-semibold text-navy">{q.subject ?? q.body.slice(0, 60) + "…"}</div>
                <div className="text-[12px] text-text-2">{CHANNEL[q.channel].label} · {q.fromName} — <span className="font-semibold">{q.phishing ? "луйвар" : "жинхэнэ"}</span></div>
                <p className="mt-1 text-small text-text">{q.why}</p>
              </li>
            ))}
          </ul>
        </div>
      )}
      <div className="mt-5 rounded-btn bg-navy p-4 text-small text-white/85">
        <div className="font-semibold text-lime">Санаж явах 4 дүрэм</div>
        <ul className="mt-1.5 list-disc space-y-0.5 pl-5">
          <li>Яаруулж, айлгаж байвал — зогсоод бодоорой.</li>
          <li>Нууц үг, код, картын мэдээлэл хэзээ ч мессежээр бүү өг.</li>
          <li>Холбоос дарахын оронд хаягийг өөрөө бичиж эсвэл апп-аар ор.</li>
          <li>Танил хүн мөнгө гуйвал утсаар залгаж шалга.</li>
        </ul>
      </div>
    </div>
  );
}

// ── Яаралтай тусламж ──────────────────────────────────────────────────
export function Emergency() {
  return (
    <section className="mt-12">
      <SectionHead id="emergency" eyebrow="Яаралтай тусламж" title="Хакердуулсан эсвэл луйварт өртсөн бол яах вэ?"
        description="Эхний 1 цаг хамгийн чухал. Нөхцөл байдлаа сонгоод алхмуудыг дарааллаар нь хийгээрэй." />
      <div className="mt-4 grid gap-3 lg:grid-cols-2">
        {PLAYBOOKS.map((p) => (
          <details key={p.key} className="group rounded-card border border-border bg-surface shadow-card open:border-risk-red/30">
            <summary className="flex cursor-pointer list-none items-center gap-3 px-5 py-4 [&::-webkit-details-marker]:hidden">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-risk-red-bg text-risk-red"><Icon name="alert" className="h-4 w-4" strokeWidth={2.2} /></span>
              <span className="flex-1">
                <span className="block font-semibold text-navy">{p.title}</span>
                <span className="block text-[12px] text-text-2">{p.when}</span>
              </span>
              <Icon name="chevron" className="h-5 w-5 text-text-2 transition-transform group-open:rotate-180" />
            </summary>
            <ol className="space-y-2 border-t border-border px-5 py-4">
              {p.steps.map((s, i) => (
                <li key={i} className="flex gap-2.5 text-small text-text">
                  <span className="num mt-px inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-navy text-[11px] font-bold text-lime">{i + 1}</span>
                  <span>
                    {s.text}
                    {s.url && <> — <a href={s.url} target="_blank" rel="noopener noreferrer" className="font-semibold text-brand underline">нээх</a></>}
                  </span>
                </li>
              ))}
            </ol>
          </details>
        ))}
      </div>
    </section>
  );
}

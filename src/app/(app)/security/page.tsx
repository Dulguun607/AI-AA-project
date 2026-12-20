"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useShellStatus } from "@/components/shellStatus";
import { PageHeader, Skeleton } from "@/components/ui";
import type { FootprintResponse } from "@/lib/types";
import { EMPTY_STATE, buildActions, computeScore, loadState, recordHistory, storageKey, type SecurityState } from "@/lib/security";
import { Breakdown, ScoreHero, SectionNav } from "@/components/security/Overview";
import { ActionPlan, Exposure } from "@/components/security/ActionPlan";
import { HabitsSection, TwoFaSection } from "@/components/security/Checklists";
import { Emergency, LinkChecker, PhishingQuiz } from "@/components/security/Tools";

// «Аюулгүй байдал» — нэгдсэн оноо, үйлдлийн төлөвлөгөө, 2FA, дадал, холбоос шалгагч, фишинг тест, яаралтай заавар.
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
    try { setState(loadState(localStorage.getItem(key))); } catch { setState(EMPTY_STATE); }
  }, [key, status?.loggedIn]);

  const update = useCallback((fn: (s: SecurityState) => SecurityState) => {
    setState((prev) => {
      const next = fn(prev ?? EMPTY_STATE);
      try { localStorage.setItem(key, JSON.stringify(next)); } catch { /* хадгалах боломжгүй бол санах ойд үлдээнэ */ }
      return next;
    });
  }, [key]);

  const loaded = !!state && (!!fp || fpError);
  const score = useMemo(() => (state ? computeScore(fp, state) : null), [fp, state]);
  const actions = useMemo(() => (state ? buildActions(fp, state) : []), [fp, state]);

  // Өдөрт нэг удаа онооны түүхэнд бичнэ
  useEffect(() => {
    if (!loaded || !score) return;
    const today = new Date().toLocaleDateString("sv-SE"); // YYYY-MM-DD, локал цагаар
    update((s) => {
      const h = recordHistory(s.history, score.score, today);
      return h ? { ...s, history: h } : s;
    });
  }, [loaded, score?.score, update]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!loaded || !score || !state) return <SecuritySkeleton />;

  const open = actions.filter((a) => !state.done[a.id]);
  const top3 = open.slice(0, 3);
  const potential = Math.min(100, score.score + top3.reduce((a, x) => a + x.gain, 0));

  const reset = () => {
    if (!confirm("2FA, дадлын хариулт, хийсэн алхам, тестийн оноо, онооны түүх бүгд устна. Үргэлжлүүлэх үү?")) return;
    update(() => EMPTY_STATE);
  };

  return (
    <div>
      <PageHeader eyebrow="Хамгаалалт" title="Аюулгүй байдал"
        description="Таны цахим аюулгүй байдлын ойролцоо үнэлгээ, түүнийг сайжруулах алхмууд, өдөр тутмын хэрэгслүүд." />
      <SectionNav />

      <div className="grid items-stretch gap-6 lg:grid-cols-[1fr_1.15fr]">
        <ScoreHero score={score.score} grade={score.grade} potential={potential} top={top3} history={state.history} />
        <Breakdown parts={score.parts} />
      </div>

      <div id="plan" className="mt-6 grid scroll-mt-24 items-start gap-6 lg:grid-cols-[1.4fr_1fr]">
        <ActionPlan actions={actions} state={state} fp={fp} update={update} />
        <Exposure fp={fp} />
      </div>

      <TwoFaSection state={state} update={update} />
      <HabitsSection state={state} update={update} />
      <LinkChecker />
      <PhishingQuiz best={state.quizBest} onFinish={(n) => update((s) => ({ ...s, quizBest: Math.max(n, s.quizBest ?? 0) }))} />
      <Emergency />

      <div className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-5">
        <p className="max-w-[80ch] text-small text-text-2">
          Оноо нь таны имэйлээс илэрсэн мэдээлэл ба таны хариулт дээр тулгуурласан ойролцоо үнэлгээ. Хариулт, онооны түүх зөвхөн энэ хөтчид хадгалагдана.
        </p>
        <button onClick={reset} className="text-small font-semibold text-text-2 underline hover:text-risk-red">Үнэлгээг эхнээс нь</button>
      </div>
    </div>
  );
}

function SecuritySkeleton() {
  return (
    <div>
      <Skeleton className="h-4 w-28" /><Skeleton className="mt-3 h-10 w-64" /><Skeleton className="mb-8 mt-3 h-5 w-96 max-w-full" />
      <div className="grid gap-6 lg:grid-cols-2"><Skeleton className="h-[280px]" /><Skeleton className="h-[280px]" /></div>
      <div className="mt-6 grid gap-6 lg:grid-cols-[1.4fr_1fr]"><Skeleton className="h-[320px]" /><Skeleton className="h-[320px]" /></div>
    </div>
  );
}

// «Аюулгүй байдал» модуль — оноо, үйлдлийн төлөвлөгөө, задарсан мэдээлэл.
// Бүгд клиент талд тооцогдоно. Хэрэглэгчийн хариулт зөвхөн тухайн хөтөчид хадгалагдана.
import type { FootprintResponse } from "./types";
import { HABITS, QUIZ, TWOFA, type HabitGroup } from "./securityContent";

export { HABITS, PLAYBOOKS, QUIZ, TWOFA } from "./securityContent";

export type TwoFaAnswer = "yes" | "no" | "na";
export interface SecurityState {
  done: Record<string, true>;
  twofa: Record<string, TwoFaAnswer>;
  habits: Record<string, boolean>;
  quizBest: number | null;
  history: { d: string; s: number }[];
}
export const EMPTY_STATE: SecurityState = { done: {}, twofa: {}, habits: {}, quizBest: null, history: [] };

export function loadState(raw: string | null): SecurityState {
  if (!raw) return EMPTY_STATE;
  try {
    const p = JSON.parse(raw);
    return {
      done: p.done ?? {}, twofa: p.twofa ?? {}, habits: p.habits ?? {},
      quizBest: typeof p.quizBest === "number" ? Math.min(p.quizBest, QUIZ.length) : null,
      history: Array.isArray(p.history) ? p.history : [],
    };
  } catch {
    return EMPTY_STATE;
  }
}

// ── Задарсан мэдээлэл ─────────────────────────────────────────────────
const CLASS_ADVICE: Record<string, string> = {
  "нууц үгийн хэш": "Тэр нууц үгийг өөр газар давтан ашигладаг бол бүгдийг нь солиорой.",
  "утасны дугаар": "Танихгүй дугаараас ирэх SMS, дуудлагад болгоомжтой хандаарай.",
  "картын мэдээлэл": "Банкандаа мэдэгдэж, картаа солиулах эсэхээ шийдээрэй.",
  "картын хэсэгчилсэн мэдээлэл": "Хуулгаа тогтмол шалгаарай.",
  "нууц асуулт, хариулт": "Нууц асуултынхаа хариултыг өөрчлөөрэй.",
  "гэрийн хаяг": "Хүргэлт, шуудангийн нэрээр ирэх луйврын мессежээс болгоомжлоорой.",
  "төрсөн огноо": "Төрсөн огноогоо нууц үг, PIN кодонд бүү ашиглаарай.",
  "имэйл": "Фишинг имэйл ирэх магадлал өндөр — тест хэсгийг үзээрэй.",
};
const CLASS_ORDER = ["нууц үгийн хэш", "картын мэдээлэл", "нууц асуулт, хариулт", "утасны дугаар", "гэрийн хаяг", "төрсөн огноо"];

export function exposure(fp: FootprintResponse) {
  const counts = new Map<string, { count: number; services: string[] }>();
  for (const r of fp.risks) {
    if (r.riskLevel !== "red" && r.riskLevel !== "yellow") continue;
    for (const c of r.dataClasses) {
      if (c.startsWith("бусад")) continue;
      const e = counts.get(c) ?? { count: 0, services: [] };
      e.count++;
      if (e.services.length < 3) e.services.push(r.serviceName);
      counts.set(c, e);
    }
  }
  return [...counts.entries()]
    .map(([label, e]) => ({ label, count: e.count, services: e.services, advice: CLASS_ADVICE[label] ?? null, critical: CLASS_ORDER.includes(label) }))
    .sort((a, b) => Number(b.critical) - Number(a.critical) || b.count - a.count);
}

// ── Оноо ба үйлдлийн төлөвлөгөө ──────────────────────────────────────
export const W = { breach: 30, twofa: 25, pw: 15, dev: 10, quiz: 15, forgotten: 5 } as const;
const FORGOTTEN_IN_PLAN = 5;

export interface Action {
  id: string;
  title: string;
  sub: string;
  href: string | null;
  external: boolean;
  gain: number;
  kind: "breach" | "twofa" | "habit" | "forgotten" | "quiz";
  twofaKey?: string;
  habitKey?: string;
  urgent?: boolean;
}

function twofaCounts(s: SecurityState) {
  let yes = 0, no = 0, na = 0;
  for (const t of TWOFA) {
    const a = s.twofa[t.key];
    if (a === "yes") yes++; else if (a === "no") no++; else if (a === "na") na++;
  }
  const relevant = TWOFA.length - na;
  return { yes, no, na, unanswered: relevant - yes - no, relevant, per: relevant ? W.twofa / relevant : 0 };
}

export function habitCounts(s: SecurityState, group: HabitGroup) {
  const items = HABITS.filter((h) => h.group === group);
  let good = 0, bad = 0;
  for (const h of items) {
    const a = s.habits[h.key];
    if (a === undefined) continue;
    if (a === h.good) good++; else bad++;
  }
  return { good, bad, unanswered: items.length - good - bad, total: items.length, per: W[group] / items.length };
}

export function buildActions(fp: FootprintResponse | null, s: SecurityState): Action[] {
  const out: Action[] = [];
  if (fp && fp.breachCatalog === "ok") {
    for (const r of fp.risks) {
      if (!r.actionUrl) continue;
      const year = r.breachDate?.slice(0, 4) ?? "";
      if (r.riskLevel === "red")
        out.push({ id: `breach:${r.id}`, title: `${r.serviceName}-ийн нууц үгийг солих`, sub: `${year} оны алдагдалд өртсөн, та одоо ч ашиглаж байгаа бололтой`, href: r.actionUrl, external: true, gain: 8, kind: "breach", urgent: true });
      else if (r.riskLevel === "yellow")
        out.push({ id: `breach:${r.id}`, title: `${r.serviceName} бүртгэлээ шалгах`, sub: `${year} оны алдагдалд өртсөн`, href: r.actionUrl, external: true, gain: 2, kind: "breach" });
    }
  }
  const tf = twofaCounts(s);
  for (const t of TWOFA) {
    if (s.twofa[t.key] === "no")
      out.push({ id: `twofa:${t.key}`, title: `${t.name}-д 2FA идэвхжүүлэх`, sub: t.hint, href: t.url ?? "#twofa", external: !!t.url, gain: Math.round(tf.per), kind: "twofa", twofaKey: t.key, urgent: t.key === "google" || t.key === "bank" });
  }
  if (tf.unanswered > 0)
    out.push({ id: "twofa:fill", title: "2FA шалгах хэсгийг бөглөх", sub: `${tf.unanswered} акаунтын хариулт дутуу`, href: "#twofa", external: false, gain: Math.round(tf.per * tf.unanswered * 0.5), kind: "twofa" });

  for (const h of HABITS) {
    const a = s.habits[h.key];
    if (a !== undefined && a !== h.good)
      out.push({ id: `habit:${h.key}`, title: habitTitle(h.key), sub: h.tip, href: h.url ?? null, external: !!h.url, gain: Math.round(W[h.group] / HABITS.filter((x) => x.group === h.group).length), kind: "habit", habitKey: h.key });
  }
  const unansweredHabits = (["pw", "dev"] as const).reduce((n, g) => n + habitCounts(s, g).unanswered, 0);
  if (unansweredHabits > 0)
    out.push({ id: "habit:fill", title: "Дадлын асуулгад хариулах", sub: `${unansweredHabits} асуулт · 1 минут`, href: "#habits", external: false, gain: Math.round(unansweredHabits * 1.2), kind: "habit" });

  if (s.quizBest == null)
    out.push({ id: "quiz", title: "Фишинг таних тест өгөх", sub: `${QUIZ.length} жишээ мессеж · 3 минут`, href: "#phishing", external: false, gain: W.quiz, kind: "quiz" });
  for (const f of (fp?.forgotten ?? []).slice(0, FORGOTTEN_IN_PLAN))
    out.push({ id: `forgotten:${f.id}`, title: `${f.serviceName} бүртгэлээ устгах`, sub: "Хэрэглэхээ больсон бүртгэл — ирээдүйн алдагдлын эрсдэл", href: f.deleteUrl, external: true, gain: 1, kind: "forgotten" });
  return out.sort((a, b) => Number(!!b.urgent) - Number(!!a.urgent) || b.gain - a.gain);
}

const HABIT_TITLES: Record<string, string> = {
  pm: "Нууц үг хадгалагч ашиглаж эхлэх",
  unique: "Давхардсан нууц үгнүүдээ солих",
  length: "Нууц үгээ 12+ тэмдэгттэй болгох",
  shared: "Хуваалцсан нууц үгнүүдээ солих",
  recovery: "Gmail-ийн сэргээх утас, имэйлийг шалгах",
  lock: "Утсандаа түгжээ тавих",
  update: "Автомат шинэчлэлтийг асаах",
  apps: "Албан бус эх сурвалжаас суулгасан апп-уудаа устгах",
  wifi: "Нийтийн Wi-Fi дээр мобайл дата ашиглах",
  sim: "SIM картдаа PIN тавих",
};
function habitTitle(key: string) {
  return HABIT_TITLES[key] ?? key;
}

export type Grade = "A" | "B" | "C" | "D" | "F";
export interface ScorePart { key: string; label: string; got: number; max: number; note: string; href: string }
export interface ScoreResult { score: number; grade: Grade; parts: ScorePart[]; breachUnknown: boolean }

export function computeScore(fp: FootprintResponse | null, s: SecurityState): ScoreResult {
  const breachUnknown = !fp || fp.breachCatalog !== "ok";
  let breach: number = W.breach;
  let openRed = 0, openYellow = 0;
  if (!breachUnknown) {
    for (const r of fp!.risks) {
      if (!r.actionUrl || s.done[`breach:${r.id}`]) continue;
      if (r.riskLevel === "red") openRed++;
      else if (r.riskLevel === "yellow") openYellow++;
    }
    // Яаралтай: тус бүр −8 (дээд тал −24), анхаарах: тус бүр −2 (дээд тал −10)
    breach = Math.max(0, W.breach - Math.min(24, openRed * 8) - Math.min(10, openYellow * 2));
  }
  const plannedForgotten = (fp?.forgotten ?? []).slice(0, FORGOTTEN_IN_PLAN);
  const openForgotten = plannedForgotten.filter((f) => !s.done[`forgotten:${f.id}`]).length;
  const forgotten = Math.max(0, W.forgotten - openForgotten);
  const tf = twofaCounts(s);
  const twofa = tf.relevant ? Math.round((tf.yes / tf.relevant) * W.twofa) : W.twofa;
  const pwC = habitCounts(s, "pw");
  const devC = habitCounts(s, "dev");
  const pw = Math.round((pwC.good / pwC.total) * W.pw);
  const dev = Math.round((devC.good / devC.total) * W.dev);
  const quiz = s.quizBest == null ? 0 : Math.round((s.quizBest / QUIZ.length) * W.quiz);

  const score = Math.min(100, breach + twofa + pw + dev + quiz + forgotten);
  return {
    score, grade: gradeOf(score), breachUnknown,
    parts: [
      { key: "breach", label: "Алдагдалд өртсөн бүртгэл", got: breach, max: W.breach, href: "#plan", note: breachUnknown ? "Мэдээлэл ачаалагдаагүй" : openRed + openYellow === 0 ? "Шийдээгүй алдагдал алга" : `${openRed} яаралтай · ${openYellow} анхаарах үлдсэн` },
      { key: "twofa", label: "Хоёр шатлалт баталгаажуулалт", got: twofa, max: W.twofa, href: "#twofa", note: `${tf.yes}/${tf.relevant} идэвхтэй${tf.unanswered ? ` · ${tf.unanswered} хариулаагүй` : ""}` },
      { key: "pw", label: "Нууц үгийн дадал", got: pw, max: W.pw, href: "#habits", note: pwC.unanswered === pwC.total ? "Хариулаагүй" : `${pwC.good}/${pwC.total} сайн дадал` },
      { key: "dev", label: "Төхөөрөмжийн хамгаалалт", got: dev, max: W.dev, href: "#habits", note: devC.unanswered === devC.total ? "Хариулаагүй" : `${devC.good}/${devC.total} сайн дадал` },
      { key: "quiz", label: "Фишинг таних чадвар", got: quiz, max: W.quiz, href: "#phishing", note: s.quizBest == null ? "Тест өгөөгүй" : `${s.quizBest}/${QUIZ.length} зөв` },
      { key: "forgotten", label: "Мартагдсан бүртгэл", got: forgotten, max: W.forgotten, href: "#plan", note: openForgotten ? `${openForgotten} устгаагүй` : "Цэвэрхэн" },
    ],
  };
}

export function gradeOf(score: number): Grade {
  return score >= 85 ? "A" : score >= 70 ? "B" : score >= 55 ? "C" : score >= 40 ? "D" : "F";
}

/** Өдөрт нэг бичлэг: тухайн өдрийн сүүлийн оноо. Сүүлийн 30-ыг хадгална. */
export function recordHistory(history: SecurityState["history"], score: number, today: string): SecurityState["history"] | null {
  const last = history[history.length - 1];
  if (last && last.d === today) {
    if (last.s === score) return null;
    return [...history.slice(0, -1), { d: today, s: score }];
  }
  return [...history, { d: today, s: score }].slice(-30);
}

export function storageKey(email: string | undefined) {
  return `ulmur.security.${email ?? "anon"}`;
}

export type Update = (fn: (s: SecurityState) => SecurityState) => void;

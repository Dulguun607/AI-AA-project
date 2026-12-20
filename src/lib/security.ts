// «Аюулгүй байдал» модуль — оноо, үйлдлийн төлөвлөгөө, 2FA жагсаалт, фишинг тест.
// Бүгд клиент талд тооцогдоно. Хэрэглэгчийн хариулт (2FA, хийсэн алхам, тестийн оноо) зөвхөн тухайн хөтөчид хадгалагдана.
import type { FootprintResponse } from "./types";

export type TwoFaAnswer = "yes" | "no" | "na";
export interface SecurityState {
  done: Record<string, true>;
  twofa: Record<string, TwoFaAnswer>;
  quizBest: number | null;
}
export const EMPTY_STATE: SecurityState = { done: {}, twofa: {}, quizBest: null };

// ── 2FA ────────────────────────────────────────────────────────────────
export const TWOFA: { key: string; name: string; url: string | null; hint: string }[] = [
  { key: "google", name: "Google (Gmail)", url: "https://myaccount.google.com/signinoptions/twosv", hint: "Таны бусад бүх бүртгэлийн түлхүүр — хамгийн чухал" },
  { key: "facebook", name: "Facebook", url: "https://accountscenter.facebook.com/password_and_security/two_factor", hint: "Messenger-ээр дамжих луйврын гол бай" },
  { key: "instagram", name: "Instagram", url: "https://accountscenter.instagram.com/password_and_security/two_factor", hint: "Хакердуулбал таны нэрээр мөнгө гуйж бичнэ" },
  { key: "apple", name: "Apple ID / iCloud", url: "https://account.apple.com/account/manage", hint: "Утас, зураг, нөөц хуулбарт хандах эрх" },
  { key: "microsoft", name: "Microsoft (Outlook, Office)", url: "https://account.microsoft.com/security", hint: "Ажлын имэйл, баримт бичиг" },
  { key: "bank", name: "Интернэт банк", url: null, hint: "Банкныхаа апп-ын тохиргооноос нэвтрэлтийн баталгаажуулалтыг шалгаарай" },
];

// ── Фишинг тест (жишээ имэйлүүд — сургалтын зориулалттай, зохиомол) ───────
export interface QuizItem {
  id: string;
  fromName: string;
  fromAddr: string;
  subject: string;
  body: string;
  link?: string;
  phishing: boolean;
  why: string;
  flags: string[];
}
export const QUIZ: QuizItem[] = [
  {
    id: "q1", fromName: "Google", fromAddr: "no-reply@accounts.google.com", subject: "Шинэ төхөөрөмжөөс нэвтэрлээ",
    body: "Таны бүртгэлд Windows компьютерээс нэвтэрсэн байна. Хэрэв энэ та биш бол хөтчөөрөө myaccount.google.com руу орж шалгана уу.",
    phishing: false, why: "Илгээгчийн домэйн жинхэнэ, нууц үг асуухгүй, холбоос дарахыг шаардахгүй — хаягийг өөрөө бичиж орохыг зөвлөж байна.",
    flags: ["Жинхэнэ домэйн: accounts.google.com", "Нууц үг, код асуугаагүй"],
  },
  {
    id: "q2", fromName: "Банкны мэдэгдэл", fromAddr: "alert@bank-secure-mn.com", subject: "ЯАРАЛТАЙ: Таны данс 24 цагийн дотор хаагдана",
    body: "Таны дансанд сэжигтэй гүйлгээ илэрлээ. Данс хаагдахаас сэргийлж доорх холбоосоор нэвтэрч, картын мэдээллээ баталгаажуулна уу.",
    link: "http://bank-secure-mn.com/login", phishing: true, why: "Айлган яаруулж, холбоосоор нэвтрүүлж картын мэдээлэл авах гэж байна. Банк ийм зүйл имэйлээр хэзээ ч гуйдаггүй.",
    flags: ["Айлгаж яаруулж байна", "Танихгүй домэйн", "Картын мэдээлэл гуйж байна"],
  },
  {
    id: "q3", fromName: "Хүргэлтийн үйлчилгээ", fromAddr: "delivery@post-mn-track.xyz", subject: "Таны илгээмж хүргэгдсэнгүй",
    body: "Хаяг дутуу тул илгээмжийг буцаах гэж байна. 2,500₮ хураамжаа төлж, хүргэлтээ дахин товлоорой.",
    link: "https://post-mn-track.xyz/pay", phishing: true, why: "Бага дүнгээр итгүүлж картын мэдээлэл авах түгээмэл луйвар. .xyz мэт хачин домэйн сэрэмжлүүлэг.",
    flags: ["Хачин домэйн (.xyz)", "Жижиг төлбөр нэхэж байна", "Та юу ч захиалаагүй байж болно"],
  },
  {
    id: "q4", fromName: "Netflix", fromAddr: "billing@netfIix-support.com", subject: "Төлбөр амжилтгүй боллоо",
    body: "Таны сүүлийн төлбөр татагдсангүй. Үйлчилгээ зогсохоос өмнө төлбөрийн мэдээллээ шинэчилнэ үү.",
    link: "https://netfIix-support.com/update", phishing: true, why: "«netfIix» — жижиг «l»-ийн оронд том «I» үсэг тавьсан хуурамч домэйн. Жинхэнэ үйлчилгээний апп руугаа шууд орж шалгаарай.",
    flags: ["Үсэг сольсон домэйн: netfIix", "Төлбөрийн мэдээлэл шинэчлэхийг шахаж байна"],
  },
  {
    id: "q5", fromName: "Б. Ганбат (Захирал)", fromAddr: "ganbat.director.office@gmail.com", subject: "Яаралтай нэг юм гуймаар байна",
    body: "Би хуралтай байгаа тул утсаа авч чадахгүй. 50,000₮-ийн 5 ширхэг карт худалдаж аваад кодыг нь надад шууд илгээгээрэй. Дараа нь буцааж өгнө.",
    phishing: true, why: "«Захирлын луйвар» — танил хүний нэрийг ашиглаж, хувийн Gmail-ээс яаруулж, карт эсвэл шилжүүлэг гуйдаг. Утсаар нь залгаж шалгаарай.",
    flags: ["Байгууллагын бус хувийн имэйл", "Яаруулж, утсаар холбогдохоос зайлсхийж байна", "Карт, код гуйж байна"],
  },
  {
    id: "q6", fromName: "GitHub", fromAddr: "noreply@github.com", subject: "Таны нууц үг солигдлоо",
    body: "Таны бүртгэлийн нууц үг саяхан солигдлоо. Хэрэв та өөрөө солиогүй бол хөтчөөрөө github.com руу орж аюулгүй байдлын тохиргоогоо шалгана уу.",
    phishing: false, why: "Жинхэнэ домэйн, мэдээлэл өгч буй мэдэгдэл. Ямар нэг зүйл гуйхгүй, хаягийг өөрөө бичиж орохыг зөвлөсөн.",
    flags: ["Жинхэнэ домэйн: github.com", "Юу ч гуйгаагүй"],
  },
];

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
  const counts = new Map<string, number>();
  for (const r of fp.risks) {
    if (r.riskLevel !== "red" && r.riskLevel !== "yellow") continue;
    for (const c of r.dataClasses) if (!c.startsWith("бусад")) counts.set(c, (counts.get(c) ?? 0) + 1);
  }
  return [...counts.entries()]
    .map(([label, count]) => ({ label, count, advice: CLASS_ADVICE[label] ?? null, critical: CLASS_ORDER.includes(label) }))
    .sort((a, b) => Number(b.critical) - Number(a.critical) || b.count - a.count);
}

// ── Үйлдлийн төлөвлөгөө ба оноо ──────────────────────────────────────
export interface Action {
  id: string;
  title: string;
  sub: string;
  href: string | null;
  external: boolean;
  gain: number;
  kind: "breach" | "twofa" | "forgotten" | "quiz";
  twofaKey?: string;
}

const W = { breach: 40, forgotten: 10, twofa: 35, quiz: 15 };
const FORGOTTEN_IN_PLAN = 5;

export function buildActions(fp: FootprintResponse | null, s: SecurityState): Action[] {
  const out: Action[] = [];
  if (fp && fp.breachCatalog === "ok") {
    for (const r of fp.risks) {
      if (!r.actionUrl) continue;
      if (r.riskLevel === "red")
        out.push({ id: `breach:${r.id}`, title: `${r.serviceName}-ийн нууц үгийг солих`, sub: `${r.breachDate?.slice(0, 4) ?? ""} оны алдагдалд өртсөн, та одоо ч ашиглаж байгаа бололтой`, href: r.actionUrl, external: true, gain: 10, kind: "breach" });
      else if (r.riskLevel === "yellow")
        out.push({ id: `breach:${r.id}`, title: `${r.serviceName} бүртгэлээ шалгах`, sub: `${r.breachDate?.slice(0, 4) ?? ""} оны алдагдалд өртсөн`, href: r.actionUrl, external: true, gain: 2, kind: "breach" });
    }
  }
  const tf = twofaCounts(s);
  for (const t of TWOFA) {
    if (s.twofa[t.key] === "no")
      out.push({ id: `twofa:${t.key}`, title: `${t.name}-д 2FA идэвхжүүлэх`, sub: t.hint, href: t.url, external: true, gain: tf.per, kind: "twofa", twofaKey: t.key });
  }
  if (tf.unanswered > 0)
    out.push({ id: "twofa:fill", title: "2FA шалгах хуудсыг бөглөх", sub: `${tf.unanswered} акаунтын хариулт дутуу`, href: "#twofa", external: false, gain: Math.round(tf.per * tf.unanswered * 0.5), kind: "twofa" });
  if (s.quizBest == null)
    out.push({ id: "quiz", title: "Фишинг таних тест өгөх", sub: "6 жишээ имэйл · 2 минут", href: "#phishing", external: false, gain: W.quiz, kind: "quiz" });
  for (const f of (fp?.forgotten ?? []).slice(0, FORGOTTEN_IN_PLAN))
    out.push({ id: `forgotten:${f.id}`, title: `${f.serviceName} бүртгэлээ устгах`, sub: "Хэрэглэхээ больсон бүртгэл — ирээдүйн алдагдлын эрсдэл", href: f.deleteUrl, external: true, gain: 2, kind: "forgotten" });
  return out.sort((a, b) => b.gain - a.gain);
}

function twofaCounts(s: SecurityState) {
  let yes = 0, no = 0, na = 0;
  for (const t of TWOFA) {
    const a = s.twofa[t.key];
    if (a === "yes") yes++; else if (a === "no") no++; else if (a === "na") na++;
  }
  const relevant = TWOFA.length - na;
  return { yes, no, na, unanswered: relevant - yes - no, relevant, per: relevant ? Math.round(W.twofa / relevant) : 0 };
}

export interface ScoreResult {
  score: number;
  grade: "A" | "B" | "C" | "D" | "F";
  parts: { key: string; label: string; got: number; max: number; note: string }[];
  breachUnknown: boolean;
}

export function computeScore(fp: FootprintResponse | null, s: SecurityState): ScoreResult {
  const breachUnknown = !fp || fp.breachCatalog !== "ok";
  let breach = W.breach;
  let openRed = 0, openYellow = 0;
  if (!breachUnknown) {
    for (const r of fp!.risks) {
      if (!r.actionUrl || s.done[`breach:${r.id}`]) continue;
      if (r.riskLevel === "red") openRed++;
      else if (r.riskLevel === "yellow") openYellow++;
    }
    // Яаралтай: тус бүр −10 (дээд тал −30), анхаарах: тус бүр −2 (дээд тал −14)
    breach = Math.max(0, W.breach - Math.min(30, openRed * 10) - Math.min(14, openYellow * 2));
  }
  const plannedForgotten = (fp?.forgotten ?? []).slice(0, FORGOTTEN_IN_PLAN);
  const openForgotten = plannedForgotten.filter((f) => !s.done[`forgotten:${f.id}`]).length;
  const forgotten = Math.max(0, W.forgotten - openForgotten * 2);
  const tf = twofaCounts(s);
  const twofa = tf.relevant ? Math.round((tf.yes / tf.relevant) * W.twofa) : W.twofa;
  const quiz = s.quizBest == null ? 0 : Math.round((s.quizBest / QUIZ.length) * W.quiz);

  const score = Math.min(100, breach + forgotten + twofa + quiz);
  const grade = score >= 85 ? "A" : score >= 70 ? "B" : score >= 55 ? "C" : score >= 40 ? "D" : "F";
  return {
    score, grade, breachUnknown,
    parts: [
      { key: "breach", label: "Алдагдалд өртсөн бүртгэл", got: breach, max: W.breach, note: breachUnknown ? "Мэдээлэл ачаалагдаагүй" : `${openRed} яаралтай · ${openYellow} анхаарах үлдсэн` },
      { key: "twofa", label: "Хоёр шатлалт баталгаажуулалт", got: twofa, max: W.twofa, note: `${tf.yes}/${tf.relevant} идэвхтэй` },
      { key: "quiz", label: "Фишинг таних чадвар", got: quiz, max: W.quiz, note: s.quizBest == null ? "Тест өгөөгүй" : `${s.quizBest}/${QUIZ.length} зөв` },
      { key: "forgotten", label: "Мартагдсан бүртгэл", got: forgotten, max: W.forgotten, note: `${openForgotten} устгаагүй` },
    ],
  };
}

export function storageKey(email: string | undefined) {
  return `ulmur.security.${email ?? "anon"}`;
}

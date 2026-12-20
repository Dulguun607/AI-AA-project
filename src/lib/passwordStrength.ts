// Нууц үгийн чанарын үнэлгээ — зөвхөн хөтөч дотор ажиллана. Нууц үг хаашаа ч илгээгдэхгүй, хадгалагдахгүй.
// Үр дүнд нууц үг өөрөө ордоггүй: зөвхөн оноо, шалгуурын үр дүн.

export type StrengthScore = 0 | 1 | 2 | 3 | 4;

export type AttackKey = "online_throttled" | "online" | "offline_slow" | "offline_fast";

export interface AttackScenario {
  key: AttackKey;
  label: string;
  desc: string;
  /** Дундаж тайлах хугацаа, секундээр */
  seconds: number;
  time: string;
}

export interface StrengthResult {
  score: StrengthScore;
  label: string;
  /** Хамгийн муу тохиолдол (офлайн, хурдан хэш) */
  crackTime: string;
  crackSeconds: number;
  /** Тэмдэгтийн тоо */
  length: number;
  /** Ашигласан тэмдэгтийн сангийн хэмжээ */
  pool: number;
  /** Ойролцоо энтропи, битээр */
  bits: number;
  scenarios: AttackScenario[];
  checks: { key: string; label: string; ok: boolean }[];
  tip: string | null;
}

// Хамгийн түгээмэл нууц үгс (жижиг үсгээр, төгсгөлийн тоо/тэмдэгтийг хассан хэлбэрээр шалгана)
const COMMON = new Set([
  "123456", "1234567", "12345678", "123456789", "1234567890", "111111", "000000", "123123", "654321", "666666", "121212",
  "password", "passw0rd", "p@ssw0rd", "qwerty", "qwertyuiop", "asdfgh", "asdfghjkl", "zxcvbnm", "1q2w3e4r", "1qaz2wsx",
  "abc123", "iloveyou", "admin", "administrator", "welcome", "monkey", "dragon", "letmein", "football", "baseball",
  "sunshine", "princess", "master", "shadow", "superman", "batman", "trustno1", "hello", "freedom", "whatever",
  "login", "starwars", "secret", "love", "test", "guest", "user", "root", "changeme", "default",
  "mongolia", "mongol", "ulaanbaatar", "chinggis", "genghis", "nuuts", "nuutsug", "нууцүг", "нууц",
]);

const SEQS = ["abcdefghijklmnopqrstuvwxyz", "0123456789", "qwertyuiop", "asdfghjkl", "zxcvbnm", "йцукенгшщзхъ", "фывапролджэ"];

/** «abc», «321», «qwe» мэт 3+ тэмдэгтийн дараалалд орсон тэмдэгтийн тоо */
function sequenceChars(pw: string): number {
  const s = [...pw.toLowerCase()];
  const marked = new Array(s.length).fill(false);
  for (let i = 0; i + 3 <= s.length; i++) {
    const chunk = s.slice(i, i + 3).join("");
    const rev = [...chunk].reverse().join("");
    if (SEQS.some((q) => q.includes(chunk) || q.includes(rev))) marked[i] = marked[i + 1] = marked[i + 2] = true;
  }
  return marked.filter(Boolean).length;
}

function repeatedPenalty(pw: string): number {
  // "aaaa" → 3 тэмдэгт илүүдэл; "abab" → 2 тэмдэгт илүүдэл
  let extra = 0;
  for (let i = 1; i < pw.length; i++) if (pw[i] === pw[i - 1]) extra++;
  const m = pw.match(/(.{2,})\1+/g);
  if (m) extra += m.reduce((a, x) => a + Math.floor(x.length / 2), 0);
  return extra;
}

function isCommon(pw: string): boolean {
  const s = pw.toLowerCase();
  if (COMMON.has(s)) return true;
  const core = s.replace(/[\d!@#$%^&*._\-]+$/u, "").replace(/^[\d!@#$%^&*._\-]+/u, "");
  return core.length > 0 && COMMON.has(core);
}

function fmtDuration(sec: number): string {
  if (sec < 1) return "агшин зуур";
  const units: [number, string][] = [
    [60, "секунд"], [60, "минут"], [24, "цаг"], [30, "хоног"], [12, "сар"], [100, "жил"],
  ];
  let v = sec;
  for (const [step, name] of units.slice(0, 5)) {
    if (v < step) return `${Math.max(1, Math.round(v))} ${name}`;
    v /= step;
  }
  // v одоо жилээр
  if (v < 1000) return `${Math.round(v)} жил`;
  if (v < 1e6) return `${Math.round(v / 1e3)} мянган жил`;
  if (v < 1e9) return `${Math.round(v / 1e6)} сая жил`;
  if (v < 1e12) return `${Math.round(v / 1e9)} тэрбум жил`;
  return "их наяд жил";
}

export { fmtDuration };

// zxcvbn-ий түгээмэл таамаглал: секундэд хийх таамгийн тоо
const ATTACKS: { key: AttackKey; label: string; desc: string; rate: number }[] = [
  { key: "online_throttled", label: "Сайтаар, хамгаалалттай", desc: "Нэвтрэх хуудсаар цагт 100 оролдлого (түгжээ, CAPTCHA-тай)", rate: 100 / 3600 },
  { key: "online", label: "Сайтаар, хамгаалалтгүй", desc: "Нэвтрэх хуудсаар секундэд 10 оролдлого", rate: 10 },
  { key: "offline_slow", label: "Сангаас, удаан хэш", desc: "Сайтын нууц үгийн сан алдагдсан, bcrypt зэрэг удаан хэштэй", rate: 1e4 },
  { key: "offline_fast", label: "Сангаас, хурдан хэш", desc: "Сан алдагдсан, MD5/SHA-1 хэш, GPU-гаар секундэд 10 тэрбум", rate: 1e10 },
];

const LABELS = ["Маш сул", "Сул", "Дунд", "Сайн", "Маш сайн"] as const;

export function scorePassword(pw: string): StrengthResult {
  const lower = /\p{Ll}/u.test(pw);
  const upper = /\p{Lu}/u.test(pw);
  const digit = /\d/.test(pw);
  const symbol = /[^\p{L}\d\s]/u.test(pw);
  const nonLatin = /[^\x00-\x7F]/.test(pw);
  const common = isCommon(pw);
  const seqN = sequenceChars(pw);
  const seq = seqN > 0;
  const rep = repeatedPenalty(pw);
  const len = [...pw].length;
  // Урт нууц үгэнд «rr», «tt» мэт энгийн давхар үсэг байх нь хэвийн
  const patterned = seq || rep >= Math.max(2, Math.ceil(len / 6));

  let pool = 0;
  if (lower) pool += 26;
  if (upper) pool += 26;
  if (digit) pool += 10;
  if (symbol) pool += 33;
  if (nonLatin) pool += 33; // кирилл үсэг нэмэлт олон янз байдал өгнө
  if (/\s/.test(pw)) pool += 1;
  pool = Math.max(pool, 10);

  const effLen = Math.max(1, len - rep - Math.ceil(seqN * 0.75));
  let bits = effLen * Math.log2(pool);
  if (common) bits = Math.min(bits, 10);
  else if (/^\d+$/.test(pw)) bits = Math.min(bits, len * 3.32);

  const score: StrengthScore = bits < 28 ? 0 : bits < 40 ? 1 : bits < 60 ? 2 : bits < 80 ? 3 : 4;
  const guesses = Math.pow(2, bits) / 2; // дунджаар түлхүүрийн орон зайн хагас
  const scenarios: AttackScenario[] = ATTACKS.map((a) => {
    const sec = guesses / a.rate;
    return { key: a.key, label: a.label, desc: a.desc, seconds: sec, time: fmtDuration(sec) };
  });
  const seconds = scenarios[scenarios.length - 1].seconds;

  const checks = [
    { key: "len", label: "12+ тэмдэгт", ok: len >= 12 },
    { key: "lower", label: "Жижиг үсэг", ok: lower },
    { key: "upper", label: "Том үсэг", ok: upper },
    { key: "digit", label: "Тоо", ok: digit },
    { key: "symbol", label: "Тусгай тэмдэгт", ok: symbol },
    { key: "common", label: "Түгээмэл нууц үг биш", ok: !common },
    { key: "pattern", label: "Давталт, дараалалгүй", ok: !patterned },
  ];

  let tip: string | null = null;
  if (common) tip = "Энэ нь хамгийн түгээмэл нууц үгсийн нэг. Огт өөр нууц үг сонгоорой.";
  else if (len < 12) tip = "Уртыг нь 12-оос дээш болгоорой. Хэд хэдэн санамсаргүй үгийг холбох нь хамгийн амар арга.";
  else if (patterned) tip = "«123», «abc», «qwe», «aaa» мэт давталт, дарааллаас зайлсхийгээрэй.";
  else if (!symbol || !upper || !digit) tip = "Том үсэг, тоо, тусгай тэмдэгт нэмбэл илүү бат бөх болно.";
  else if (score < 4) tip = "Улам урт болгож, сайт бүрт өөр нууц үг ашиглаарай.";

  return {
    score, label: LABELS[score], crackTime: fmtDuration(seconds), crackSeconds: seconds,
    length: len, pool, bits: Math.round(bits), scenarios, checks, tip,
  };
}

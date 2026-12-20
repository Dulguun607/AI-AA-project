// Сошиал залгамжийн төлөвлөгөө — хэрэглэгчийн сонголт зөвхөн хөтчид (localStorage) хадгалагдана.
export type Choice = "delete" | "memorial" | "transfer" | "cancel";
export const CHOICE_LABEL: Record<Choice, string> = { delete: "Устгах", memorial: "Дурсгалын болгох", transfer: "Шилжүүлэх", cancel: "Цуцлах" };
export const SUB_CHOICES: Choice[] = ["cancel", "transfer"];
export const ACC_CHOICES: Choice[] = ["delete", "memorial", "transfer"];

export interface LegacyPlan {
  trustee: string;
  choices: Record<string, Choice>; // түлхүүр: "sub:<нэр>" эсвэл "acc:<домэйн>"
  contacts: Record<string, boolean>;
  printedAt: string | null;
}
export const EMPTY_PLAN: LegacyPlan = { trustee: "", choices: {}, contacts: {}, printedAt: null };

export const planKey = (email: string | undefined) => `ulmur.legacy.${email ?? "anon"}`;
export function loadPlan(raw: string | null): LegacyPlan {
  if (!raw) return EMPTY_PLAN;
  try {
    const p = JSON.parse(raw);
    return { trustee: typeof p.trustee === "string" ? p.trustee : "", choices: p.choices ?? {}, contacts: p.contacts ?? {}, printedAt: p.printedAt ?? null };
  } catch {
    return EMPTY_PLAN;
  }
}

/** Платформуудын өөрсдийн залгамжлагч / идэвхгүй акаунтын тохиргоо */
export const CONTACTS: { key: string; name: string; what: string; url: string }[] = [
  { key: "google", name: "Google — Inactive Account Manager", what: "Gmail, Drive, зураг таныг удаан идэвхгүй болоход итгэмжит хүнд шилжинэ", url: "https://myaccount.google.com/inactive" },
  { key: "facebook", name: "Facebook — Legacy contact", what: "Дурсгалын хуудсыг хариуцах хүнээ сонгоно", url: "https://www.facebook.com/help/1568013990080948" },
  { key: "apple", name: "Apple — Legacy Contact", what: "iCloud-ын зураг, файлд хандах эрхийг үлдээнэ", url: "https://support.apple.com/en-us/102631" },
];

export function readiness(plan: LegacyPlan, itemKeys: string[]) {
  const withChoice = itemKeys.filter((k) => plan.choices[k]).length;
  const steps = [
    { key: "trustee", label: "Итгэмжит хүнээ нэрлэх", done: plan.trustee.trim().length > 0 },
    { key: "choices", label: `Бүртгэл бүрд заавар үлдээх (${withChoice}/${itemKeys.length})`, done: itemKeys.length > 0 && withChoice === itemKeys.length, partial: itemKeys.length ? withChoice / itemKeys.length : 0 },
    ...CONTACTS.map((c) => ({ key: `contact:${c.key}`, label: c.name.split(" — ")[0] + "-д залгамжлагч тохируулах", done: !!plan.contacts[c.key] })),
    { key: "printed", label: "Баримтаа хэвлэж, найдвартай газар хадгалах", done: !!plan.printedAt },
  ];
  const score = steps.reduce((t, s) => t + (s.done ? 1 : "partial" in s && s.partial ? s.partial : 0), 0);
  return { steps, pct: Math.round((score / steps.length) * 100) };
}

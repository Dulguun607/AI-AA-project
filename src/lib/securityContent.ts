// «Аюулгүй байдал» модулийн тогтмол агуулга: 2FA заавар, дадлын асуулга, фишинг жишээ, яаралтай заавар.
// Фишинг жишээнүүд бүгд зохиомол, сургалтын зориулалттай.

// ── 2FA ────────────────────────────────────────────────────────────────
export interface TwoFaService { key: string; name: string; url: string | null; hint: string; steps: string[] }
export const TWOFA: TwoFaService[] = [
  {
    key: "google", name: "Google (Gmail)", url: "https://myaccount.google.com/signinoptions/twosv",
    hint: "Таны бусад бүх бүртгэлийн түлхүүр — хамгийн чухал",
    steps: ["myaccount.google.com → Security (Аюулгүй байдал)", "2-Step Verification → Get started", "Google Authenticator апп эсвэл утасны мэдэгдлийг сонгоно", "Нөөц кодуудаа (backup codes) хэвлэж эсвэл бичиж хадгална"],
  },
  {
    key: "facebook", name: "Facebook", url: "https://accountscenter.facebook.com/password_and_security/two_factor",
    hint: "Messenger-ээр дамжих луйврын гол бай",
    steps: ["Settings → Accounts Center", "Password and security → Two-factor authentication", "Бүртгэлээ сонгоод Authentication app-ийг сонгоно", "SMS-ээс илүү authentication app аюулгүй"],
  },
  {
    key: "instagram", name: "Instagram", url: "https://accountscenter.instagram.com/password_and_security/two_factor",
    hint: "Хакердуулбал таны нэрээр мөнгө гуйж бичнэ",
    steps: ["Profile → ☰ → Accounts Center", "Password and security → Two-factor authentication", "Authentication app-ийг сонгож QR кодыг уншуулна"],
  },
  {
    key: "apple", name: "Apple ID / iCloud", url: "https://account.apple.com/account/manage",
    hint: "Утас, зураг, нөөц хуулбарт хандах эрх",
    steps: ["iPhone: Settings → [таны нэр] → Sign-In & Security", "Two-Factor Authentication → Turn On", "Итгэмжлэгдсэн утасны дугаараа шалгана"],
  },
  {
    key: "microsoft", name: "Microsoft (Outlook, Office)", url: "https://account.microsoft.com/security",
    hint: "Ажлын имэйл, баримт бичиг",
    steps: ["account.microsoft.com/security", "Advanced security options → Two-step verification → Turn on", "Microsoft Authenticator апп-ыг холбоно"],
  },
  {
    key: "telegram", name: "Telegram", url: null,
    hint: "SMS кодыг хулгайлаад акаунтыг булаах тохиолдол олон",
    steps: ["Settings → Privacy and Security", "Two-Step Verification → нэмэлт нууц үг тавина", "Сэргээх имэйл хаягаа оруулна"],
  },
  {
    key: "tiktok", name: "TikTok", url: null,
    hint: "Дагагчтай акаунтыг худалдах зорилгоор булаадаг",
    steps: ["Profile → ☰ → Settings and privacy", "Security → 2-step verification", "Имэйл ба SMS эсвэл authenticator апп сонгоно"],
  },
  {
    key: "bank", name: "Интернэт банк", url: null,
    hint: "Мөнгөтэй шууд холбоотой",
    steps: ["Банкныхаа апп → Тохиргоо → Нэвтрэлт / Аюулгүй байдал", "Биометр (хурууны хээ, царай) нэвтрэлтийг асаана", "Гүйлгээний нэмэлт баталгаажуулалт, мэдэгдлийг асаана"],
  },
];

// ── Дадлын асуулга ─────────────────────────────────────────────────────
export type HabitGroup = "pw" | "dev";
export interface Habit { key: string; group: HabitGroup; q: string; good: boolean; tip: string; url?: string }
export const HABITS: Habit[] = [
  { key: "pm", group: "pw", q: "Нууц үг хадгалагч (password manager эсвэл хөтчийн) ашигладаг уу?", good: true,
    tip: "Нууц үг хадгалагч ашиглавал акаунт бүрт урт, өөр нууц үг тавихад хялбар. Google Password Manager үнэгүй.", url: "https://passwords.google.com" },
  { key: "unique", group: "pw", q: "Чухал акаунт бүрт өөр өөр нууц үг ашигладаг уу?", good: true,
    tip: "Нэг сайт алдагдахад ижил нууц үгтэй бүх акаунт тань эрсдэлд орно. Эхлээд Gmail, банк, Facebook-ээс эхлээрэй." },
  { key: "length", group: "pw", q: "Нууц үгнүүд тань 12-оос дээш тэмдэгттэй юу?", good: true,
    tip: "Урт нь нийлмэлээсээ чухал. «Цаас-Морь-Ус-7» маягийн 3–4 үгтэй өгүүлбэр санахад амар, тайлахад хэцүү." },
  { key: "shared", group: "pw", q: "Нууц үгээ бусадтай (найз, хамт ажиллагсад) хуваалцдаг уу?", good: false,
    tip: "Хуваалцах шаардлагатай бол нууц үг хадгалагчийн «хуваалцах» боломжийг ашиглаж, дараа нь нууц үгээ солиорой." },
  { key: "recovery", group: "pw", q: "Gmail-дээ сэргээх утас, имэйлээ зөв тохируулсан уу?", good: true,
    tip: "Акаунтаа алдвал буцааж авах цорын ганц зам. Хуучин дугаар бүртгэлтэй үлдсэн эсэхийг шалгаарай.", url: "https://myaccount.google.com/security" },
  { key: "lock", group: "dev", q: "Утсандаа PIN, хурууны хээ эсвэл царайны түгжээ тавьсан уу?", good: true,
    tip: "Утас гээгдэхэд таны бүх акаунт, банкны апп нээлттэй үлдэнэ. 6 оронтой PIN-ээс эхлээрэй." },
  { key: "update", group: "dev", q: "Утас, компьютерээ шинэчлэлт гарахад шинэчилдэг үү?", good: true,
    tip: "Шинэчлэлтүүд мэдэгдэж буй цоорхойг хаадаг. Автомат шинэчлэлтийг асаагаарай." },
  { key: "apps", group: "dev", q: "Апп-уудаа зөвхөн App Store, Google Play-ээс суулгадаг уу?", good: true,
    tip: "Холбоосоор ирсэн .apk файл нь банкны мессеж, кодыг хулгайлдаг хортой програм байх магадлал өндөр." },
  { key: "wifi", group: "dev", q: "Кафе, нийтийн Wi-Fi-аар банкны апп, чухал акаунтдаа нэвтэрдэг үү?", good: false,
    tip: "Нийтийн Wi-Fi дээр мобайл дата ашиглаарай. Заавал бол зөвхөн https сайт, албан ёсны апп ашиглана." },
  { key: "sim", group: "dev", q: "SIM картдаа PIN код тохируулсан уу?", good: true,
    tip: "Утас хулгайлагдахад SIM-ийг өөр утсанд хийж таны SMS кодыг авахаас хамгаална. Утасны тохиргооны «SIM PIN» хэсэгт байдаг." },
];

// ── Фишинг тест ───────────────────────────────────────────────────────
export type Channel = "email" | "sms" | "chat";
export interface QuizItem {
  id: string;
  channel: Channel;
  fromName: string;
  fromAddr: string;
  subject?: string;
  body: string;
  link?: string;
  phishing: boolean;
  why: string;
  flags: string[];
}
export const QUIZ: QuizItem[] = [
  {
    id: "q1", channel: "email", fromName: "Google", fromAddr: "no-reply@accounts.google.com", subject: "Шинэ төхөөрөмжөөс нэвтэрлээ",
    body: "Таны бүртгэлд Windows компьютерээс нэвтэрсэн байна. Хэрэв энэ та биш бол хөтчөөрөө myaccount.google.com руу орж шалгана уу.",
    phishing: false, why: "Илгээгчийн домэйн жинхэнэ, нууц үг асуухгүй, холбоос дарахыг шаардахгүй — хаягийг өөрөө бичиж орохыг зөвлөж байна.",
    flags: ["Жинхэнэ домэйн: accounts.google.com", "Нууц үг, код асуугаагүй"],
  },
  {
    id: "q2", channel: "email", fromName: "Банкны мэдэгдэл", fromAddr: "alert@bank-secure-mn.com", subject: "ЯАРАЛТАЙ: Таны данс 24 цагийн дотор хаагдана",
    body: "Таны дансанд сэжигтэй гүйлгээ илэрлээ. Данс хаагдахаас сэргийлж доорх холбоосоор нэвтэрч, картын мэдээллээ баталгаажуулна уу.",
    link: "http://bank-secure-mn.com/login", phishing: true, why: "Айлган яаруулж, холбоосоор нэвтрүүлж картын мэдээлэл авах гэж байна. Банк ийм зүйл имэйлээр хэзээ ч гуйдаггүй.",
    flags: ["Айлгаж яаруулж байна", "Танихгүй домэйн", "Картын мэдээлэл гуйж байна"],
  },
  {
    id: "q3", channel: "sms", fromName: "+976 8011 2233", fromAddr: "SMS",
    body: "Таны илгээмж хаяг дутуу тул буцаагдах гэж байна. 2,500₮ хураамж төлж хүргэлтээ дахин товлоно уу: post-mn-track.xyz/pay",
    phishing: true, why: "Бага дүнгээр итгүүлж картын мэдээлэл авах түгээмэл луйвар. Хувь хүний дугаараас ирсэн, .xyz мэт хачин домэйн.",
    flags: ["Хувь хүний дугаар", "Хачин домэйн (.xyz)", "Жижиг төлбөр нэхэж байна"],
  },
  {
    id: "q4", channel: "email", fromName: "Netflix", fromAddr: "billing@netfIix-support.com", subject: "Төлбөр амжилтгүй боллоо",
    body: "Таны сүүлийн төлбөр татагдсангүй. Үйлчилгээ зогсохоос өмнө төлбөрийн мэдээллээ шинэчилнэ үү.",
    link: "https://netfIix-support.com/update", phishing: true, why: "«netfIix» — жижиг «l»-ийн оронд том «I» үсэг тавьсан хуурамч домэйн. Жинхэнэ үйлчилгээний апп руугаа шууд орж шалгаарай.",
    flags: ["Үсэг сольсон домэйн: netfIix", "Төлбөрийн мэдээлэл шинэчлэхийг шахаж байна"],
  },
  {
    id: "q5", channel: "chat", fromName: "Сараа", fromAddr: "Messenger · Facebook найз",
    body: "Сайн уу 😊 Яаралтай байна, 300,000₮ зээлээд өгөөч, маргааш өглөө буцаагаад хийнэ. Миний карт гацчихсан болохоор энэ данс руу хийгээрэй: 5012 3456 78, Д.Бат",
    phishing: true, why: "Найзын акаунтыг хакердаад танилуудаас нь мөнгө гуйх нь хамгийн түгээмэл луйвар. Данс эзэмшигчийн нэр өөр байна. Найз руугаа утсаар залгаж шалгаарай.",
    flags: ["Яаруулж мөнгө гуйж байна", "Өөр хүний нэртэй данс", "Утсаар залгаж шалгаагүй"],
  },
  {
    id: "q6", channel: "email", fromName: "GitHub", fromAddr: "noreply@github.com", subject: "Таны нууц үг солигдлоо",
    body: "Таны бүртгэлийн нууц үг саяхан солигдлоо. Хэрэв та өөрөө солиогүй бол хөтчөөрөө github.com руу орж аюулгүй байдлын тохиргоогоо шалгана уу.",
    phishing: false, why: "Жинхэнэ домэйн, мэдээлэл өгч буй мэдэгдэл. Ямар нэг зүйл гуйхгүй, хаягийг өөрөө бичиж орохыг зөвлөсөн.",
    flags: ["Жинхэнэ домэйн: github.com", "Юу ч гуйгаагүй"],
  },
  {
    id: "q7", channel: "sms", fromName: "+976 9900 1188", fromAddr: "SMS",
    body: "Баяр хүргэе! Та 15 жилийн ойн сугалаанаас iPhone 16 хожлоо. Шагналаа 24 цагийн дотор авахын тулд хүргэлтийн 9,900₮-ийг төлнө үү: prize-mn.click/claim",
    phishing: true, why: "Оролцоогүй сугалаанд хожих боломжгүй. Шагнал авахын тулд мөнгө төлүүлдэг бол луйвар. Хугацаа шахаж яаруулж байна.",
    flags: ["Оролцоогүй сугалаа", "24 цаг гэж шахаж байна", "Хачин домэйн (.click)"],
  },
  {
    id: "q8", channel: "chat", fromName: "HR Manager", fromAddr: "Telegram",
    body: "Сайн байна уу! Гэрээсээ өдөрт 150,000₮ олох онлайн ажил санал болгож байна. Зөвхөн бүтээгдэхүүн «лайк»-лах. Ажлаа эхлүүлэхийн тулд 25,000₮ бүртгэлийн хураамж төлнө.",
    phishing: true, why: "Хэтэрхий амархан, өндөр орлого амлаж, эхлээд мөнгө төлүүлдэг ажил бол луйвар. Жинхэнэ ажил олгогч ажилтнаасаа мөнгө авдаггүй.",
    flags: ["Хэт өндөр орлого", "Урьдчилж мөнгө нэхэж байна", "Танихгүй хүн"],
  },
  {
    id: "q9", channel: "sms", fromName: "Таны банк", fromAddr: "Банкны богино дугаар",
    body: "Таны картаар 45,000₮-ийн худалдан авалт хийх гэж байна. Баталгаажуулах код: 482913. Энэ кодыг ХЭНД Ч бүү хэл — банкны ажилтан ч асуухгүй.",
    phishing: false, why: "Та өөрөө худалдан авалт хийж байх үед ирэх энгийн баталгаажуулах код. Холбоос, хариу нэхээгүй. Харин та юу ч худалдаж аваагүй байхад ийм код ирвэл хэнд ч бүү өг — банкиндаа мэдэгдээрэй.",
    flags: ["Банкны албан дугаар", "Холбоос байхгүй", "Кодыг хэнд ч бүү хэл гэж сануулсан"],
  },
  {
    id: "q10", channel: "email", fromName: "Б. Ганбат (Захирал)", fromAddr: "ganbat.director.office@gmail.com", subject: "Яаралтай нэг юм гуймаар байна",
    body: "Би хуралтай байгаа тул утсаа авч чадахгүй. 50,000₮-ийн 5 ширхэг карт худалдаж аваад кодыг нь надад шууд илгээгээрэй. Дараа нь буцааж өгнө.",
    phishing: true, why: "«Захирлын луйвар» — танил хүний нэрийг ашиглаж, хувийн Gmail-ээс яаруулж, карт эсвэл шилжүүлэг гуйдаг. Утсаар нь залгаж шалгаарай.",
    flags: ["Байгууллагын бус хувийн имэйл", "Утсаар холбогдохоос зайлсхийж байна", "Карт, код гуйж байна"],
  },
];

// ── Яаралтай заавар ───────────────────────────────────────────────────
export interface Playbook { key: string; title: string; when: string; steps: { text: string; url?: string }[] }
export const PLAYBOOKS: Playbook[] = [
  {
    key: "social", title: "Facebook эсвэл Instagram хакердуулсан", when: "Нэвтэрч чадахгүй болсон, эсвэл таны нэрээр мессеж бичиж байна",
    steps: [
      { text: "Facebook-ийн сэргээх хуудсаар акаунтаа буцааж авах", url: "https://www.facebook.com/hacked" },
      { text: "Instagram бол энэ хуудсаар", url: "https://www.instagram.com/hacked" },
      { text: "Найз нөхөддөө өөр сувгаар (утас, өөр апп) «миний нэрээр мөнгө гуйвал бүү өг» гэж мэдэгдэх" },
      { text: "Нэвтэрсний дараа нууц үгээ солиод, 2FA асааж, танихгүй төхөөрөмжүүдийг гаргах" },
      { text: "Ижил нууц үг ашигласан бусад акаунтынхаа нууц үгийг солих" },
    ],
  },
  {
    key: "gmail", title: "Gmail хакердуулсан", when: "Таны мэдэхгүй нэвтрэлт, илгээгээгүй имэйл, нууц үг солигдсон",
    steps: [
      { text: "Google-ийн сэргээх хуудсаар акаунтаа буцааж авах", url: "https://accounts.google.com/signin/recovery" },
      { text: "Нэвтэрсэн төхөөрөмжүүдээ шалгаж, танихгүйг нь гаргах", url: "https://myaccount.google.com/device-activity" },
      { text: "Gmail-ийн тохиргоонд таны мэдэхгүй «Forwarding» болон шүүлтүүр нэмэгдсэн эсэхийг шалгах" },
      { text: "Gmail-ээр сэргээдэг бусад акаунтуудынхаа (банк, сошиал) нууц үгийг солих" },
    ],
  },
  {
    key: "card", title: "Картын мэдээллээ оруулчихсан", when: "Хуурамч сайт, мессежид картын дугаар, CVV, код өгсөн",
    steps: [
      { text: "Банкныхаа апп-аар картаа ЯГ ОДОО түр хаах" },
      { text: "Картын ар талд байгаа банкны дугаар руу залгаж мэдэгдэх" },
      { text: "Сүүлийн гүйлгээнүүдээ шалгаж, танихгүй гүйлгээг маргаан болгон бүртгүүлэх" },
      { text: "Мөнгө алдсан бол Цагдаагийн 102 дугаарт хандах" },
    ],
  },
  {
    key: "money", title: "Луйварчинд мөнгө шилжүүлчихсэн", when: "Хуурамч ажил, зээл, худалдаа, найзын нэрээр мөнгө шилжүүлсэн",
    steps: [
      { text: "Өөрийн банк руугаа нэн даруй залгаж, гүйлгээг зогсоох хүсэлт гаргах — эхний цагууд хамгийн чухал" },
      { text: "Чат, гүйлгээний баримт, дансны дугаарыг дэлгэцийн зургаар хадгалах" },
      { text: "Цагдаагийн 102 дугаарт эсвэл ойрын хэсэгт гомдол гаргах" },
      { text: "«Мөнгийг чинь буцааж авч өгнө» гэж холбогдох хүмүүсээс болгоомжлох — энэ нь хоёр дахь луйвар байдаг" },
    ],
  },
  {
    key: "phone", title: "Утсаа гээсэн, хулгайлуулсан", when: "Утас тань бусдын гарт байж болзошгүй",
    steps: [
      { text: "iPhone бол Find My-аар түгжих, байршлыг харах", url: "https://www.icloud.com/find" },
      { text: "Android бол Find My Device-аар түгжих", url: "https://www.google.com/android/find" },
      { text: "Мобайл оператор руугаа залгаж SIM-ээ хаалгах" },
      { text: "Банкандаа мэдэгдэж, банкны апп-ын нэвтрэлтийг хаалгах" },
      { text: "Gmail-ийн нууц үгээ өөр төхөөрөмжөөс солих" },
    ],
  },
];

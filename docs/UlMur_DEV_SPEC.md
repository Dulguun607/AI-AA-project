# Ул мөр — Хөгжүүлэлтийн тодорхойлолт (DEV SPEC)

**Хувилбар** 1.0 · **Огноо** 2026-12-19 · **Эх баримт** BRD V2.2
**Pitch** 2026-12-21 · **Үлдсэн хугацаа: 2 хоног**

> Энэ файл нь BRD-ийн шаардлагыг хөгжүүлэгч (хүн эсвэл AI агент) шууд барьж чадахуйц
> хэлбэрт хөрвүүлсэн баримт. BRD нь "юу хийх вэ"-г, энэ файл нь "яаж барих вэ"-г хэлнэ.
> Зөрчилдвөл **BRD нь шаардлагын хувьд дээгүүр**, энэ файл нь хэрэгжүүлэлтийн хувьд дээгүүр.

---

## 0. Эхлэхээс өмнө — 20 минутын GO / NO-GO

**Үүнийг хийхээс нааш Модуль 6-гийн код бүү бич.**

Багийн гишүүн бүр өөрийн Gmail дээр дараах хайлтыг хийж, **гарч ирсэн өөр өөр домэйнийг тоол**:

```
("welcome to" OR "confirm your email" OR "verify your account" OR "баталгаажуулах") newer_than:3y
```

| Үр дүн | Шийдвэр |
|---|---|
| 30+ өөр домэйн | **GO** — ул мөрийн модуль (FR-18…FR-21) бүтнээрээ үргэлжилнэ |
| 10–29 домэйн | **Хэсэгчилсэн GO** — FR-18, FR-19 хий, FR-20, FR-21-ийг mock дата дээр үзүүл |
| <10 домэйн | **NO-GO** — Модуль 6-г слайд дээр үлдээ, Модуль 1–5 дээр бүх хүчээ тавь |

Үр дүнг энд бич: `Бааска ___ · Дөлгөөн ___ · Тэмка ___ · Ариука ___`

**Хоёр дахь ашиг:** энэ хайлтын гаралт нь §7-гийн `services.json`-ийн түүхий материал болно.
Домэйнуудыг файл руу хуулж ав.

---

## 1. Хугацааны бодит байдал

BRD §10-ын төлөвлөгөө 12/16-наас эхлэхээр бичигдсэн. Бодитоор **12/19 орой байна**.
Тиймээс доорх хуваарь нь BRD §10-ыг **орлоно**.

| Хэзээ | Юу |
|---|---|
| 12/19 орой (2 цаг) | GO/NO-GO тест · Google Cloud төсөл · OAuth consent · test user нэмэх · репозитор, схем |
| 12/20 (бүтэн өдөр) | Backend + илрүүлэлт + дэлгэц |
| 12/21 өглөө | Demo дата цэвэрлэх · token дахин холбох · бэлтгэл · slide |
| 12/21 | **Pitch** |

---

## 2. Demo-гийн хамрах хүрээ

BRD-д 22 шаардлага байна. **2 хоногт 22-ыг барихгүй.** Доорх хуваалт нь ханасан цэг.

### Заавал (demo унана, байхгүй бол)
| FR | Юу | Эзэн |
|---|---|---|
| FR-01, FR-02, FR-03 | Google OAuth, gmail.readonly, холболтын төлөв | Дөлгөөн |
| FR-04, FR-05 | Баримтын имэйл хайж захиалга задлах | Тэмка |
| FR-07 | Батлах / хасах | Ариука |
| FR-09, FR-10 | Жагсаалт + сарын, жилийн нийт дүн | Ариука |
| FR-18, FR-19 | Бүртгэл илрүүлэх + ул мөрийн тоо | Тэмка |
| FR-20, FR-21 | HIBP тулгалт + улаан/шар/цагаан | Дөлгөөн + Ариука |
| FR-23 | Нууц үгийн шалгалт (нэвтрэхгүйгээр) | Дөлгөөн |

### Байвал сайн
FR-06 (итгэлийн түвшин), FR-08 (гараар нэмэх), FR-13 (цуцалсан гэж тэмдэглэх), FR-22 (мартагдсан жагсаалт)

### Энэ demo-д ХИЙХГҮЙ
FR-11, FR-12 (имэйл сануулга, cron), FR-14 (бүрэн устгал — UI-д товч байг, backend нь log хийгээд болно),
FR-24 (шинэ алдагдлын мэдэгдэл), FR-25 (фишинг). Эдгээрийг **слайд дээр ярь**.

> **FR-23-ыг эхлээд бариарай.** Нэвтрэх шаардлагагүй, 1 цагийн ажил, demo-гийн хамгийн эхний
> 30 секундыг дүүргэнэ. Бусад бүх зүйл унасан ч энэ ажиллана.

---

## 3. Технологийн стек

> **ТААМАГ.** Баг өөр стек ашиглаж байвал §6–§8-ыг тэр стекдээ хөрвүүл; логик өөрчлөгдөхгүй.
> Resend-ийг BRD-д дурдсан нь Node экосистемийг илтгэж байгаа тул доорхийг санал болгов.

| Давхарга | Сонголт | Шалтгаан |
|---|---|---|
| Frontend + backend | **Next.js (App Router, TypeScript)** | Нэг репозитор, API route дотроо, deploy хурдан |
| Өгөгдлийн сан | **PostgreSQL** (Supabase эсвэл Neon үнэгүй багц) | 6 хүснэгт, SQL хангалттай |
| ORM | Prisma эсвэл шууд `pg` | Хугацаа багатай бол шууд SQL хурдан |
| Auth | **Google OAuth 2.0** шууд (`googleapis` npm) | NextAuth нэмэх нь 2 хоногт илүү дарамт |
| Hosting | **Vercel** | HTTPS автомат (SEC-06), deploy 1 минут |
| Имэйл | Resend | Demo-д хэрэггүй, 2-р шатанд |

```bash
npm i googleapis pg
# эсвэл: npm i googleapis @prisma/client && npx prisma init
```

---

## 4. Гадаад үйлчилгээ ба тохиргоо

### 4.1 Google Cloud (12/19 орой заавал дуусгана)

1. console.cloud.google.com → шинэ төсөл: `ul-mur`
2. **APIs & Services → Library → Gmail API → Enable**
3. **OAuth consent screen**: External · App name `Ул мөр` · support email · developer email
4. **Scopes**: `https://www.googleapis.com/auth/gmail.readonly` — энэ бол **restricted scope**
5. **Test users**: багийн 4 имэйл + demo акаунт — **гараар нэмэх заавал**
6. **Credentials → OAuth client ID → Web application**
   - Authorized redirect URI: `http://localhost:3000/api/auth/callback`
   - Production: `https://<domain>/api/auth/callback`

> **Анхаар (ASM-05):** verification хийгээгүй апп **Testing** горимд л ажиллана.
> Testing горимын **refresh token 7 хоногийн дараа хүчингүй болдог** гэж баримтжсан.
> Тиймээс **12/21-ний өглөө demo акаунтыг дахин холбоно** — энэ бол demo-г унагадаг №1 шалтгаан.
> Checklist-д тусдаа мөр болгож тавь.

### 4.2 HIBP — **API түлхүүр ХЭРЭГГҮЙ**

| Endpoint | Түлхүүр | Хэрэглээ |
|---|---|---|
| `GET https://haveibeenpwned.com/api/v3/breaches` | **Үгүй** | Бүх алдагдлын каталог. Өдөрт 1 удаа татаж `breaches` хүснэгтэд кэшлэнэ (BR-23) |
| `GET https://api.pwnedpasswords.com/range/{5}` | **Үгүй** | Нууц үгийн шалгалт (FR-23) |
| `GET .../breachedAccount/{email}` | Тийм (төлбөртэй) | **Бид ашиглахгүй** — домэйнээр өөрсдөө тулгана |

`User-Agent` header заавал илгээ, эс бөгөөс 403 буцаана:
```
User-Agent: ul-mur-team20
```

---

## 5. Орчны хувьсагч

```env
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
GOOGLE_REDIRECT_URI=http://localhost:3000/api/auth/callback
DATABASE_URL=postgresql://...
TOKEN_ENCRYPTION_KEY=   # 32 byte, base64. openssl rand -base64 32
HIBP_USER_AGENT=ul-mur-team20
APP_URL=http://localhost:3000
```

`.env`-ийг **git-д бүү оруул**. `.gitignore`-д `.env*` байгаа эсэхийг эхний commit-ын өмнө шалга.

---

## 6. Өгөгдлийн сангийн схем

```sql
CREATE TABLE users (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  google_id       TEXT UNIQUE NOT NULL,
  email           TEXT NOT NULL,
  name            TEXT,
  refresh_token   TEXT NOT NULL,              -- ШИФРЛЭГДСЭН, §10.1
  reminder_days   INT  NOT NULL DEFAULT 3,    -- BR-11
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_login_at   TIMESTAMPTZ
);

CREATE TABLE subscriptions (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id           UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name              TEXT NOT NULL,
  amount            NUMERIC(14,2),
  currency          TEXT,                     -- 'MNT' | 'USD'
  billing_cycle     TEXT,                     -- 'monthly' | 'yearly'
  next_payment_date DATE,                     -- BR-03
  is_trial          BOOLEAN NOT NULL DEFAULT false,
  trial_end_date    DATE,                     -- BR-04, BR-15
  card_last4        TEXT,                     -- ЗӨВХӨН 4 орон, BR-09
  source            TEXT NOT NULL,            -- 'gmail' | 'manual'
  confidence        TEXT,                     -- 'high' | 'medium' | 'low', BR-05
  status            TEXT NOT NULL DEFAULT 'pending',
                                              -- pending|active|cancelled|dismissed
  source_email_id   TEXT,                     -- Gmail message id, BR-13
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, name, status)              -- BR-10 давхардлын хамгаалалт
);

CREATE TABLE accounts (                        -- ШИНЭ, Модуль 6
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id          UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  service_name     TEXT,
  domain           TEXT NOT NULL,
  first_seen_at    DATE,
  last_email_at    DATE,                      -- BR-17
  is_active        BOOLEAN NOT NULL DEFAULT true,
  subscription_id  UUID REFERENCES subscriptions(id) ON DELETE SET NULL,
  risk_level       TEXT,                      -- 'red'|'yellow'|'white', BR-19
  status           TEXT NOT NULL DEFAULT 'active',
                                              -- active|forgotten|dismissed
  UNIQUE (user_id, domain)
);

CREATE TABLE breaches (                        -- HIBP кэш, BR-23
  id           TEXT PRIMARY KEY,              -- HIBP "Name"
  domain       TEXT,
  breach_date  DATE,
  added_date   DATE,
  pwn_count    BIGINT,
  data_classes TEXT[],
  cached_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX ON breaches (lower(domain));

CREATE TABLE reminders (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  subscription_id UUID NOT NULL REFERENCES subscriptions(id) ON DELETE CASCADE,
  sent_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
  type            TEXT,                        -- payment|trial|breach
  status          TEXT
);

CREATE TABLE phishing_flags (                  -- 2-р шат, хүснэгтийг одоо үүсгэ
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  email_id        TEXT,
  claimed_service TEXT,
  sender_domain   TEXT,
  reason          TEXT,
  detected_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE audit_log (                       -- SEC-08, 20 минутын ажил, заавал
  id         BIGSERIAL PRIMARY KEY,
  user_id    UUID,
  action     TEXT NOT NULL,   -- login|consent|scan_start|scan_end|delete_all|admin_read
  detail     JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
```

**Хэзээ ч хадгалахгүй:** нууц үг, нууц үгийн хэш, хэшийн хэсэг, имэйлийн бүтэн агуулга,
бүтэн картын дугаар. (BR-13, BR-21, BR-22)

---

## 7. Илрүүлэлтийн логик — төслийн зүрх

### 7.1 `config/services.json`

Энэ файлыг **санах ойноос бүү бич — demo акаунтаас гарга.**

```jsonc
[
  {
    "name": "Netflix",
    "domains": ["netflix.com"],         // илгээгчийн домэйн, BR-02
    "receiptSubjects": ["receipt", "payment", "your membership"],
    "category": "streaming"
  }
  // … 15 орчим
]
```

**Жагсаалт гаргах арга (15 минут):** demo акаунтад нэвтэрч дараахыг ажиллуулаад
хамгийн их давтагдсан илгээгчийн домэйнийг ав:

```
newer_than:1y (receipt OR invoice OR "payment" OR subscription OR баримт OR төлбөр)
```

### 7.2 Gmail-ээс татах

Gmail-ийн `q` параметр нь сервер талд шүүдэг — **энэ нь 60 секундын SLA-г хангах гол арга**.
Бүх имэйлийг татаад дараа нь шүүж **болохгүй**.

```ts
// Захиалгын скан
const q = `from:(${domains.join(" OR ")}) newer_than:1y`;
const { data } = await gmail.users.messages.list({ userId: "me", q, maxResults: 200 });

// Нэг имэйлийн толгойг л ав — бие нь хэрэггүй бол format: "metadata" 3–5 дахин хурдан
await gmail.users.messages.get({
  userId: "me", id, format: "metadata",
  metadataHeaders: ["From", "Subject", "Date"]
});
```

```ts
// Бүртгэлийн скан (FR-18)
const q2 = `("welcome to" OR "confirm your email" OR "verify your account"
             OR "баталгаажуулах" OR "бүртгэл амжилттай") newer_than:3y`;
```

### 7.3 Дүрмүүд — кодын хэлбэрээр

```ts
// BR-16 — бүртгэл таних
// Хэрэв баталгаажуулах загварт таарсан имэйл ирсэн бол тэр домэйнд бүртгэлтэй
account.domain       = senderDomain(msg.from);
account.first_seen_at = min(msg.date);
account.last_email_at = max(anyEmailFrom(domain).date);   // БҮХ имэйлээр, зөвхөн welcome-оор биш

// BR-17 — идэвх
account.is_active = monthsSince(account.last_email_at) <= 12;

// BR-18 — мартагдсан
account.status = (monthsSince(account.last_email_at) > 24 && !hasActivePaidSub(domain))
                 ? "forgotten" : "active";

// BR-05 — итгэлийн түвшин: илгээгч / гарчгийн загвар / дүн — хэд нь таарсан бэ
const hits = [senderMatched, subjectMatched, amountParsed].filter(Boolean).length;
confidence = hits === 3 ? "high" : hits === 2 ? "medium" : "low";
// BR-05: low → UI дээр анхдагчаар СОНГОГДОХГҮЙ

// BR-03 — дараагийн төлбөрийн огноо
next_payment_date = addCycle(lastReceiptDate, billing_cycle);

// BR-10 — давхардал үүсгэхгүй
if (existsActive(user, name)) { updateLastSeen(); } else { insertNew(); }

// BR-19 — эрсдэлийн зэрэг  ← demo-гийн гол мөч
risk =
  breached && account.is_active && hasActivePaidSub(domain) ? "red"   :
  breached                                                  ? "yellow":
                                                              "white";

// BR-06 — валют. ХАТУУ ХАНШ БИЧИХГҮЙ: нэг тогтмолоос уншиж, огноотой нь хамт харуул
const RATE = { USD_MNT: 3450, asOf: "2026-12-19" };   // config/rates.json
```

### 7.4 HIBP тулгалт (FR-20)

```ts
// Өдөрт 1 удаа, бүх хэрэглэгчид нэг кэш (BR-23)
if (hoursSince(lastCachedAt) > 24) {
  const r = await fetch("https://haveibeenpwned.com/api/v3/breaches",
                        { headers: { "User-Agent": process.env.HIBP_USER_AGENT }});
  await upsertBreaches(await r.json());        // ~900 бичлэг, түлхүүргүй
}
// Тулгалт нь SQL-ийн JOIN — гадаад дуудлага байхгүй
SELECT a.*, b.id AS breach, b.breach_date, b.data_classes
FROM accounts a LEFT JOIN breaches b ON lower(b.domain) = lower(a.domain)
WHERE a.user_id = $1;
```

### 7.5 Нууц үгийн шалгалт (FR-23) — **заавал хөтөч дээр**

```ts
// Энэ код ЗӨВХӨН хөтөч дээр ажиллана. Сервер рүү нууц үг явуулах код бичигдвэл BR-21 зөрчигдөнө.
const buf  = await crypto.subtle.digest("SHA-1", new TextEncoder().encode(pw));
const hash = [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2,"0")).join("").toUpperCase();
const prefix = hash.slice(0,5), suffix = hash.slice(5);

const res  = await fetch(`https://api.pwnedpasswords.com/range/${prefix}`);  // зөвхөн 5 тэмдэгт гарна
const line = (await res.text()).split("\n").find(l => l.startsWith(suffix));
const count = line ? parseInt(line.split(":")[1]) : 0;
// hash, prefix, suffix, count — аль нь ч сервер рүү явахгүй, хаана ч хадгалагдахгүй (BR-22)
```

---

## 8. API endpoint

| Method | Зам | Юу хийх | FR |
|---|---|---|---|
| GET | `/api/auth/login` | Google руу чиглүүлнэ | FR-01 |
| GET | `/api/auth/callback` | Код солилцож refresh_token шифрлэж хадгална | FR-01, FR-02 |
| GET | `/api/auth/status` | Холболтын төлөв, token хүчинтэй эсэх | FR-03 |
| POST | `/api/scan` | Хоёр сканыг зэрэг ажиллуулна (SSE эсвэл poll) | FR-04, FR-18 |
| GET | `/api/subscriptions` | Жагсаалт + нийт дүн | FR-09, FR-10 |
| PATCH | `/api/subscriptions/:id` | Батлах / хасах / цуцалсан | FR-07, FR-13 |
| POST | `/api/subscriptions` | Гараар нэмэх | FR-08 |
| GET | `/api/footprint` | Бүртгэл + эрсдэлийн зэрэг | FR-19, FR-20, FR-21 |
| DELETE | `/api/account` | Бүх өгөгдөл устгах | FR-14 |

`/api/password-check` **байхгүй** — шалгалт бүхэлдээ хөтөч дээр.

---

## 9. Дэлгэц

| # | Дэлгэц | Агуулга |
|---|---|---|
| 1 | **Нүүр** | Нэг өгүүлбэр + нууц үгийн шалгуур (нэвтрэхгүйгээр) + "Gmail холбох" |
| 2 | **Скан** | Явцын заалт, хоёр мөр: "Баримт шалгаж байна" / "Бүртгэл шалгаж байна" |
| 3 | **Мөнгө** | Сарын ба жилийн нийт дүн том · жагсаалт огноогоор · батлах/хасах |
| 4 | **Ул мөр** | Нийт / идэвхтэй / идэвхгүй гурван тоо · улаан→шар→цагаан жагсаалт |

**UI-гийн хоёр хатуу дүрэм:**
- **BR-25** — эрсдэлийн мөр бүрт хийх үйлдэл дагалдана. Үйлдэлгүй мөр гаргахгүй.
- **FR-21** — цагаан зэргийн мөр анхдагчаар нуугдана ("N мөр нуугдсан" товчтой).

---

## 10. Аюулгүй байдал — 2 хоногт заавал хийх хэсэг

BRD-д SEC-01…SEC-16 байна. Бүгдийг 2 хоногт хийхгүй. **Доорх 6-г код руу заавал оруул** —
үлдсэн нь баримтын амлалт хэвээр.

### 10.1 refresh_token шифрлэх (SEC-07, SEC-13)
```ts
import crypto from "crypto";
const key = Buffer.from(process.env.TOKEN_ENCRYPTION_KEY!, "base64");
export function enc(t: string) {
  const iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv("aes-256-gcm", key, iv);
  const out = Buffer.concat([c.update(t,"utf8"), c.final()]);
  return Buffer.concat([iv, c.getAuthTag(), out]).toString("base64");
}
```
> 2 хоногийн хувилбар. BRD-д амласан KMS нь 2-р шат — үүнийг pitch дээр **ил хэл**,
> "одоо env түлхүүр, продакшнд KMS" гэвэл шүүгч хүлээж авна. Нуувал асуудал болно.

### 10.2 Бусад тав
| SEC | Хийх зүйл | Хугацаа |
|---|---|---|
| SEC-06 | Vercel-д deploy → HTTPS автомат. localhost дээр demo хийхгүй | 0 |
| SEC-08 | `audit_log`-д login, consent, scan_start/end, delete_all бичих | 20 мин |
| SEC-12 | Demo акаунт тусдаа, хувийн захидалгүй. Хувийн Gmail-ээр demo хийхгүй | 0 |
| SEC-16 | Хэрэглэгчид өдөрт 3 скан (сангийн энгийн тоолуур) | 20 мин |
| BR-21/22 | Нууц үгийн код хөтөч дээр. Network таб дээр 5 тэмдэгт л явахыг өөрсдөө шалга | — |

---

## 11. Хүлээн авалтын тест

BRD §12-д TC-01…TC-36 бий. **Pitch-ийн өмнө дараах 8-ыг гараар дамжуул:**

| TC | Шалгах зүйл |
|---|---|
| TC-04 | Demo акаунтаас 10+ захиалга илэрнэ |
| TC-06 | Санд бүтэн картын дугаар байхгүй, зөвхөн 4 орон |
| TC-08 | Батлаагүй мөр нийт дүнд ороогүй |
| TC-19 | 20+ өөр домэйн илэрнэ |
| TC-21 | Идэвхтэй + идэвхгүй = нийт |
| TC-24 | Улаан зөвхөн алдагдалтай+идэвхтэй+төлбөртэй мөрд өгөгдсөн |
| TC-25 | Эрсдэлийн мөр бүрт үйлдэл дагалдсан |
| TC-27 | Network таб дээр зөвхөн 5 тэмдэгт гарсан |

TC-27-г **pitch дээр шууд үзүүлж болно** — хөтчийн DevTools нээгээд харуулах нь
нууцлалын амлалтыг нотлох хамгийн хүчтэй 20 секунд.

---

## 12. 12/20-ны ажлын хуваарь

| Цаг | Дөлгөөн (backend) | Тэмка (илрүүлэлт) | Ариука (UI) | Бааска (дизайн/demo) |
|---|---|---|---|---|
| 09–11 | OAuth урсгал бүтэн | `services.json` гаргах | Нүүр + нууц үгийн шалгуур | Дэлгэцийн урсгал |
| 11–13 | `/api/scan` араг яс, audit_log | Баримтын parser (FR-05) | Захиалгын жагсаалт | Слайдын бүтэц |
| 14–16 | HIBP кэш + тулгалт (FR-20) | Бүртгэлийн parser (FR-18) | Ул мөрийн дэлгэц | Demo script бичих |
| 16–18 | Эрсдэлийн зэрэг (BR-19) | Итгэлийн түвшин (BR-05) | Улаан/шар/цагаан харуулалт | Слайд |
| 18–20 | Deploy, SEC-16 | Дүрэм тохируулах | Батлах/хасах | Demo дасгал №1 |
| 20–21 | **Бүгд: TC §11-ийг дамжуулах** | | | |

**Интеграцийн цэг:** 13:00 ба 18:00-д 15 минутын sync. Parser-ийн гаралтын JSON бүтцийг
**09:00-д тохирч ав** — эс бөгөөс 16:00-д хоёр тал таарахгүй.

---

## 13. Demo script (4 минут)

1. **0:00–0:30** Нууц үгийн шалгуур. Нэвтрэхгүй. Үр дүн шууд. DevTools нээж 5 тэмдэгт л явсныг үзүүл.
2. **0:30–1:00** "Энэ сайн, гэхдээ таны аль бүртгэлд хамаатай нь мэдэгдэхгүй." → Gmail холбох.
3. **1:00–1:40** Скан. Хоёр мөр зэрэг явна. **Нэг зөвшөөрөл, нэг скан, хоёр гаралт.**
4. **1:40–2:30** Мөнгө: сард X₮, жилд Y₮. Мартагдсан нэгийг зааж үзүүл.
5. **2:30–3:30** Ул мөр: "47 бүртгэл, 31 нь 2 жил хэрэглэгдээгүй." Улаан мөр → "энд бүртгэлтэй,
   одоо ч төлж байна, алдагдсан. Нууц үгээ яг одоо сольё."
6. **3:30–4:00** Хоёрдугаар шат: сарын мониторинг, Монголын үйлчилгээ, банкны мэдэгдэл.

**Demo эхлэхийн өмнөх checklist:**
- [ ] 12/21 өглөө demo акаунтыг **дахин холбосон** (token!)
- [ ] Demo акаунтад улаан зэрэглэлийн мөр **дор хаяж нэг** гарч байгаа
- [ ] Интернэт тасарвал: бэлэн дэлгэцийн бичлэг (2 минут) гар дээр байгаа
- [ ] Vercel дээр deploy хийгдсэн, localhost ашиглахгүй

---

## 14. Юуг mock хийх вэ

Mock хийх нь зөв — **гэхдээ demo дээр mock гэдгийг нуухгүй.** Шүүгч асуувал шууд хэл.

| Зүйл | Mock үү | Яаж |
|---|---|---|
| Gmail-ээс татах | **Үгүй** | Бодит байх ёстой, энэ бол бүтээгдэхүүний гол |
| HIBP каталог | Үгүй | Үнэгүй, түлхүүргүй — бодитоор тат |
| Имэйл сануулга (FR-11) | **Тийм** | Илгээх дэлгэцийн зураг үзүүл |
| Шинэ алдагдлын мэдэгдэл (FR-24) | **Тийм** | Слайд |
| Фишинг (FR-25) | **Тийм** | Слайд |
| Мартагдсан бүртгэл (FR-22) | Хэсэгчилсэн | Жагсаалт бодит, устгах холбоос гараар |

---

## 15. Мэдэгдэж буй цоорхой

Эдгээрийг pitch дээр асуувал **ил хүлээн зөвшөөр** — нуух оролдлого нь илүү эрсдэлтэй.

1. **KMS байхгүй** — refresh_token env түлхүүрээр шифрлэгдсэн. Продакшны төлөвлөгөө BRD §8.2 SEC-13-д бий.
2. **CASA үнэлгээ хийгээгүй** — restricted scope тул продакшнд гарахад шаардлагатай. 2-р шат (BRD §11).
3. **Монголын үйлчилгээ дэмжигдээгүй** — дэмжсэн 15 нь бүгд гадаадынх. Энэ нь мэдэгдэж буй цоорхой,
   хамгийн эхний roadmap зүйл (BRD F-29).
4. **Retention автоматжаагүй** — 12 сарын дүрэм BRD §8.3-д бичигдсэн, кодонд ороогүй.
5. **Логийн хадгалалт** — `audit_log` бичигдэнэ, 12 сарын устгал хийгдээгүй.

---

## Хавсралт — эхний commit-д шалгах зүйл

- [ ] `.gitignore`-д `.env*`, `node_modules`, `*.log`
- [ ] `services.json` нь demo акаунтаас гаргасан, санах ойноос биш
- [ ] `TOKEN_ENCRYPTION_KEY` үүсгэгдсэн, git-д ороогүй
- [ ] `audit_log` хүснэгт үүссэн
- [ ] Нууц үгийн шалгалтын код `"use client"` дотор, сервер талд ОРООГҮЙ

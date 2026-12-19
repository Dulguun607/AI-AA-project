-- Ул мөр — DEV_SPEC §6. Ажиллуулах: npm run db:init (эсвэл psql "$DATABASE_URL" -f db/schema.sql)
CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE TABLE IF NOT EXISTS users (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  google_id       TEXT UNIQUE NOT NULL,
  email           TEXT NOT NULL,
  name            TEXT,
  refresh_token   TEXT NOT NULL,              -- ШИФРЛЭГДСЭН, §10.1
  reminder_days   INT  NOT NULL DEFAULT 3,    -- BR-11
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_login_at   TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS subscriptions (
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

CREATE TABLE IF NOT EXISTS accounts (                        -- ШИНЭ, Модуль 6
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

CREATE TABLE IF NOT EXISTS breaches (                        -- HIBP кэш, BR-23
  id           TEXT PRIMARY KEY,              -- HIBP "Name"
  domain       TEXT,
  breach_date  DATE,
  added_date   DATE,
  pwn_count    BIGINT,
  data_classes TEXT[],
  cached_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS breaches_domain_idx ON breaches (lower(domain));

CREATE TABLE IF NOT EXISTS reminders (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  subscription_id UUID NOT NULL REFERENCES subscriptions(id) ON DELETE CASCADE,
  sent_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
  type            TEXT,                        -- payment|trial|breach
  status          TEXT
);

CREATE TABLE IF NOT EXISTS phishing_flags (                  -- 2-р шат, хүснэгтийг одоо үүсгэ
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  email_id        TEXT,
  claimed_service TEXT,
  sender_domain   TEXT,
  reason          TEXT,
  detected_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS audit_log (                       -- SEC-08, 20 минутын ажил, заавал
  id         BIGSERIAL PRIMARY KEY,
  user_id    UUID,
  action     TEXT NOT NULL,   -- login|consent|scan_start|scan_end|delete_all|admin_read
  detail     JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS audit_log_user_action_idx ON audit_log (user_id, action, created_at);

-- ── v1.1 migration (§9–§12) ──
-- MODULE_SPEC v1.1 §A.3 — 12/20 09:00. Давтан ажиллуулахад аюулгүй.

-- Анх илэрсэн баримтын огноо. Намтрын дүн тооцоонд ЗААВАЛ (FR-27, BR-27)
ALTER TABLE subscriptions ADD COLUMN IF NOT EXISTS started_at DATE;

-- BR-30: "Үгүй, хэрэглэж байна" дарсан бол зомби мөр дахин гарахгүй
ALTER TABLE subscriptions ADD COLUMN IF NOT EXISTS zombie_dismissed BOOLEAN NOT NULL DEFAULT false;

-- services.json-ийн category
ALTER TABLE accounts ADD COLUMN IF NOT EXISTS category TEXT;

-- FR-29: demo-д гараар ононо (scripts/link-household.mjs). Урилгын урсгал 2-р шат
ALTER TABLE users ADD COLUMN IF NOT EXISTS household_peer_id UUID REFERENCES users(id) ON DELETE SET NULL;

-- ── 002: гэр бүлийн урилга ──
-- Гэр бүлийн урилга (FR-29 урилгын урсгал). Давтан ажиллуулахад аюулгүй.
-- Түүхий токен зөвхөн имэйлд байна — санд зөвхөн SHA-256 хэш нь хадгалагдана.
CREATE TABLE IF NOT EXISTS household_invites (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  inviter_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  invitee_email  TEXT NOT NULL,
  token_hash     TEXT NOT NULL UNIQUE,
  status         TEXT NOT NULL DEFAULT 'pending',   -- pending|accepted|declined|revoked
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at     TIMESTAMPTZ NOT NULL,
  responded_at   TIMESTAMPTZ,
  accepted_by    UUID REFERENCES users(id) ON DELETE SET NULL
);
CREATE INDEX IF NOT EXISTS household_invites_email_idx ON household_invites (lower(invitee_email), status);
CREATE INDEX IF NOT EXISTS household_invites_inviter_idx ON household_invites (inviter_id, status);

-- ── 003: олон гишүүнтэй гэр бүл ──
-- Олон гишүүнтэй гэр бүл. Давтан ажиллуулахад аюулгүй.
-- users.household_peer_id (2 хүний холбоос) → households + household_members руу шилжинэ.
CREATE TABLE IF NOT EXISTS households (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  created_by  UUID REFERENCES users(id) ON DELETE SET NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS household_members (
  household_id  UUID NOT NULL REFERENCES households(id) ON DELETE CASCADE,
  user_id       UUID NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE, -- нэг хүн нэг л гэр бүлд
  role          TEXT NOT NULL DEFAULT 'member',                              -- owner | member
  joined_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (household_id, user_id)
);

-- Өмнөх хос холболтуудыг шилжүүлэх
DO $$
DECLARE r RECORD; hid UUID;
BEGIN
  FOR r IN
    SELECT a.id AS a_id, b.id AS b_id
    FROM users a JOIN users b ON a.household_peer_id = b.id AND b.household_peer_id = a.id
    WHERE a.id < b.id
      AND NOT EXISTS (SELECT 1 FROM household_members m WHERE m.user_id IN (a.id, b.id))
  LOOP
    INSERT INTO households (created_by) VALUES (r.a_id) RETURNING id INTO hid;
    INSERT INTO household_members (household_id, user_id, role) VALUES (hid, r.a_id, 'owner'), (hid, r.b_id, 'member');
  END LOOP;
  UPDATE users SET household_peer_id = NULL WHERE household_peer_id IS NOT NULL;
END $$;

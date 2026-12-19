-- MODULE_SPEC v1.1 §A.3 — 12/20 09:00. Давтан ажиллуулахад аюулгүй.
-- Ажиллуулах: npm run db:init (schema.sql-ийн төгсгөлд мөн орсон)

-- Анх илэрсэн баримтын огноо. Намтрын дүн тооцоонд ЗААВАЛ (FR-27, BR-27)
ALTER TABLE subscriptions ADD COLUMN IF NOT EXISTS started_at DATE;

-- BR-30: "Үгүй, хэрэглэж байна" дарсан бол зомби мөр дахин гарахгүй
ALTER TABLE subscriptions ADD COLUMN IF NOT EXISTS zombie_dismissed BOOLEAN NOT NULL DEFAULT false;

-- services.json-ийн category
ALTER TABLE accounts ADD COLUMN IF NOT EXISTS category TEXT;

-- FR-29: demo-д гараар ононо (scripts/link-household.mjs). Урилгын урсгал 2-р шат
ALTER TABLE users ADD COLUMN IF NOT EXISTS household_peer_id UUID REFERENCES users(id) ON DELETE SET NULL;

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

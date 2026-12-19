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

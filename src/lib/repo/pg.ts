import "server-only";
import pg from "pg";
import type { Repo, AuditAction } from "./types";
import type { Account, Breach, HouseholdInvite, HouseholdMember, NewAccount, NewSubscription, Subscription, User } from "../types";

// DATE → "YYYY-MM-DD" мөр, NUMERIC → number, BIGINT → number
pg.types.setTypeParser(1082, (v) => v);
pg.types.setTypeParser(1700, (v) => parseFloat(v));
pg.types.setTypeParser(20, (v) => Number(v));

const g = globalThis as unknown as { __ulmurPool?: pg.Pool };
function pool(): pg.Pool {
  if (!g.__ulmurPool) {
    const url = process.env.DATABASE_URL!;
    g.__ulmurPool = new pg.Pool({
      connectionString: url,
      max: Number(process.env.PG_POOL_MAX ?? 5),
      ssl: /localhost|127\.0\.0\.1|sslmode=disable/.test(url) ? false : { rejectUnauthorized: false },
    });
  }
  return g.__ulmurPool;
}
const q = <T extends pg.QueryResultRow = any>(text: string, params: unknown[] = []) => pool().query<T>(text, params);

const iso = (v: unknown) => (v instanceof Date ? v.toISOString() : (v as string | null));

function toUser(r: any): User {
  return {
    id: r.id, googleId: r.google_id, email: r.email, name: r.name, refreshToken: r.refresh_token,
    reminderDays: r.reminder_days, createdAt: iso(r.created_at)!, lastLoginAt: iso(r.last_login_at),
    householdPeerId: r.household_peer_id ?? null,
  };
}
function toSub(r: any): Subscription {
  return {
    id: r.id, userId: r.user_id, name: r.name, amount: r.amount, currency: r.currency, billingCycle: r.billing_cycle,
    nextPaymentDate: r.next_payment_date, isTrial: r.is_trial, trialEndDate: r.trial_end_date, cardLast4: r.card_last4,
    source: r.source, confidence: r.confidence, status: r.status, sourceEmailId: r.source_email_id,
    startedAt: r.started_at ?? null, zombieDismissed: !!r.zombie_dismissed, createdAt: iso(r.created_at)!,
  };
}
function toAccount(r: any): Account {
  return {
    id: r.id, userId: r.user_id, serviceName: r.service_name, domain: r.domain, firstSeenAt: r.first_seen_at,
    lastEmailAt: r.last_email_at, isActive: r.is_active, subscriptionId: r.subscription_id, riskLevel: r.risk_level, status: r.status,
    category: r.category ?? null,
  };
}

function toMember(r: any): HouseholdMember {
  return { householdId: r.household_id, userId: r.user_id, role: r.role, joinedAt: iso(r.joined_at)! };
}

function toInvite(r: any): HouseholdInvite {
  return {
    id: r.id, inviterId: r.inviter_id, inviteeEmail: r.invitee_email, tokenHash: r.token_hash, status: r.status,
    createdAt: iso(r.created_at)!, expiresAt: iso(r.expires_at)!, respondedAt: iso(r.responded_at), acceptedBy: r.accepted_by,
  };
}

const SUB_COLS: Record<keyof NewSubscription, string> = {
  name: "name", amount: "amount", currency: "currency", billingCycle: "billing_cycle", nextPaymentDate: "next_payment_date",
  isTrial: "is_trial", trialEndDate: "trial_end_date", cardLast4: "card_last4", source: "source", confidence: "confidence",
  status: "status", sourceEmailId: "source_email_id", startedAt: "started_at", zombieDismissed: "zombie_dismissed",
};

export const pgRepo: Repo = {
  async upsertUser(u) {
    const { rows } = await q(
      `INSERT INTO users (google_id, email, name, refresh_token, last_login_at)
       VALUES ($1,$2,$3,$4, now())
       ON CONFLICT (google_id) DO UPDATE SET email=EXCLUDED.email, name=EXCLUDED.name,
         refresh_token=EXCLUDED.refresh_token, last_login_at=now()
       RETURNING *`,
      [u.googleId, u.email, u.name, u.refreshToken],
    );
    return toUser(rows[0]);
  },
  async getUser(id) {
    const { rows } = await q(`SELECT * FROM users WHERE id=$1`, [id]);
    return rows[0] ? toUser(rows[0]) : null;
  },
  async getUserByGoogleId(googleId) {
    const { rows } = await q(`SELECT * FROM users WHERE google_id=$1`, [googleId]);
    return rows[0] ? toUser(rows[0]) : null;
  },
  async updateUser(id, p) {
    const sets: string[] = [];
    const vals: unknown[] = [];
    if (p.refreshToken !== undefined) { vals.push(p.refreshToken); sets.push(`refresh_token=$${vals.length}`); }
    if (p.reminderDays !== undefined) { vals.push(p.reminderDays); sets.push(`reminder_days=$${vals.length}`); }
    if (p.lastLoginAt !== undefined) { vals.push(p.lastLoginAt); sets.push(`last_login_at=$${vals.length}`); }
    if (p.householdPeerId !== undefined) { vals.push(p.householdPeerId); sets.push(`household_peer_id=$${vals.length}`); }
    if (!sets.length) return;
    vals.push(id);
    await q(`UPDATE users SET ${sets.join(",")} WHERE id=$${vals.length}`, vals);
  },
  async deleteUser(id) {
    await q(`DELETE FROM users WHERE id=$1`, [id]); // CASCADE: subscriptions, accounts, reminders, phishing_flags
  },

  async audit(userId, action: AuditAction, detail) {
    await q(`INSERT INTO audit_log (user_id, action, detail) VALUES ($1,$2,$3)`, [userId, action, detail ? JSON.stringify(detail) : null]);
  },
  async countActionsSince(userId, action, since) {
    const { rows } = await q(`SELECT count(*)::int AS n FROM audit_log WHERE user_id=$1 AND action=$2 AND created_at >= $3`, [userId, action, since]);
    return rows[0].n;
  },

  async listSubscriptions(userId) {
    const { rows } = await q(`SELECT * FROM subscriptions WHERE user_id=$1 ORDER BY next_payment_date NULLS LAST, name`, [userId]);
    return rows.map(toSub);
  },
  async insertSubscription(userId, s) {
    const keys = Object.keys(SUB_COLS) as (keyof NewSubscription)[];
    const cols = keys.map((k) => SUB_COLS[k]);
    const vals = keys.map((k) => s[k]);
    const { rows } = await q(
      `INSERT INTO subscriptions (user_id, ${cols.join(",")}) VALUES ($1, ${cols.map((_, i) => `$${i + 2}`).join(",")}) RETURNING *`,
      [userId, ...vals],
    );
    return toSub(rows[0]);
  },
  async updateSubscription(userId, id, patch) {
    const entries = Object.entries(patch).filter(([, v]) => v !== undefined) as [keyof NewSubscription, unknown][];
    if (!entries.length) {
      const { rows } = await q(`SELECT * FROM subscriptions WHERE id=$1 AND user_id=$2`, [id, userId]);
      return rows[0] ? toSub(rows[0]) : null;
    }
    const sets = entries.map(([k], i) => `${SUB_COLS[k]}=$${i + 3}`);
    const { rows } = await q(
      `UPDATE subscriptions SET ${sets.join(",")} WHERE id=$1 AND user_id=$2 RETURNING *`,
      [id, userId, ...entries.map(([, v]) => v)],
    );
    return rows[0] ? toSub(rows[0]) : null;
  },

  async listAccounts(userId) {
    const { rows } = await q(`SELECT * FROM accounts WHERE user_id=$1 ORDER BY domain`, [userId]);
    return rows.map(toAccount);
  },
  async upsertAccount(userId, a: NewAccount) {
    const { rows } = await q(
      `INSERT INTO accounts (user_id, service_name, domain, first_seen_at, last_email_at, is_active, status, category)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
       ON CONFLICT (user_id, domain) DO UPDATE SET
         service_name = COALESCE(accounts.service_name, EXCLUDED.service_name),
         first_seen_at = LEAST(accounts.first_seen_at, EXCLUDED.first_seen_at),
         last_email_at = GREATEST(accounts.last_email_at, EXCLUDED.last_email_at),
         is_active = EXCLUDED.is_active,
         category = COALESCE(EXCLUDED.category, accounts.category),
         status = CASE WHEN accounts.status = 'dismissed' THEN 'dismissed' ELSE EXCLUDED.status END
       RETURNING *`,
      [userId, a.serviceName, a.domain, a.firstSeenAt, a.lastEmailAt, a.isActive, a.status, a.category],
    );
    return toAccount(rows[0]);
  },
  async updateAccount(userId, id, p) {
    await q(
      `UPDATE accounts SET risk_level=COALESCE($3, risk_level), subscription_id=$4, status=COALESCE($5, status) WHERE id=$1 AND user_id=$2`,
      [id, userId, p.riskLevel ?? null, p.subscriptionId ?? null, p.status ?? null],
    );
  },

  async getMembership(userId) {
    const { rows } = await q(`SELECT * FROM household_members WHERE user_id=$1`, [userId]);
    return rows[0] ? toMember(rows[0]) : null;
  },
  async listMembers(householdId) {
    const { rows } = await q(`SELECT * FROM household_members WHERE household_id=$1 ORDER BY joined_at, user_id`, [householdId]);
    return rows.map(toMember);
  },
  async createHousehold(createdBy) {
    const { rows } = await q(`INSERT INTO households (created_by) VALUES ($1) RETURNING id`, [createdBy]);
    return rows[0].id;
  },
  async addMember(householdId, userId, role) {
    await q(`INSERT INTO household_members (household_id, user_id, role) VALUES ($1,$2,$3)`, [householdId, userId, role]);
  },
  async removeMember(householdId, userId) {
    await q(`DELETE FROM household_members WHERE household_id=$1 AND user_id=$2`, [householdId, userId]);
  },
  async setMemberRole(householdId, userId, role) {
    await q(`UPDATE household_members SET role=$3 WHERE household_id=$1 AND user_id=$2`, [householdId, userId, role]);
  },
  async deleteHousehold(householdId) {
    await q(`DELETE FROM households WHERE id=$1`, [householdId]);
  },

  async createInvite(i) {
    const { rows } = await q(
      `INSERT INTO household_invites (inviter_id, invitee_email, token_hash, expires_at) VALUES ($1,$2,$3,$4) RETURNING *`,
      [i.inviterId, i.inviteeEmail, i.tokenHash, i.expiresAt],
    );
    return toInvite(rows[0]);
  },
  async getInvite(id) {
    const { rows } = await q(`SELECT * FROM household_invites WHERE id=$1`, [id]);
    return rows[0] ? toInvite(rows[0]) : null;
  },
  async getInviteByTokenHash(h) {
    const { rows } = await q(`SELECT * FROM household_invites WHERE token_hash=$1`, [h]);
    return rows[0] ? toInvite(rows[0]) : null;
  },
  async listInvites(f) {
    const where: string[] = [];
    const vals: unknown[] = [];
    if (f.inviterId) { vals.push(f.inviterId); where.push(`inviter_id=$${vals.length}`); }
    if (f.inviteeEmail) { vals.push(f.inviteeEmail.toLowerCase()); where.push(`lower(invitee_email)=$${vals.length}`); }
    if (f.status) { vals.push(f.status); where.push(`status=$${vals.length}`); }
    const { rows } = await q(`SELECT * FROM household_invites ${where.length ? `WHERE ${where.join(" AND ")}` : ""} ORDER BY created_at DESC`, vals);
    return rows.map(toInvite);
  },
  async updateInvite(id, p) {
    await q(`UPDATE household_invites SET status=$2, responded_at=now(), accepted_by=COALESCE($3, accepted_by) WHERE id=$1`, [id, p.status, p.acceptedBy ?? null]);
  },

  async breachesCachedAt() {
    const { rows } = await q(`SELECT max(cached_at) AS t FROM breaches`);
    return rows[0]?.t ? new Date(rows[0].t) : null;
  },
  async replaceBreaches(list) {
    // ~900 мөрийг нэг query-ээр (сүлжээний 900 round-trip биш)
    const rows = list.map((b) => ({ id: b.id, domain: b.domain || null, breach_date: b.breachDate, added_date: b.addedDate, pwn_count: b.pwnCount, data_classes: b.dataClasses }));
    await q(
      `INSERT INTO breaches (id, domain, breach_date, added_date, pwn_count, data_classes, cached_at)
       SELECT r.id, r.domain, r.breach_date, r.added_date, r.pwn_count,
              ARRAY(SELECT jsonb_array_elements_text(r.data_classes)), now()
       FROM jsonb_to_recordset($1::jsonb) AS r(id text, domain text, breach_date date, added_date date, pwn_count bigint, data_classes jsonb)
       ON CONFLICT (id) DO UPDATE SET domain=EXCLUDED.domain, breach_date=EXCLUDED.breach_date,
         added_date=EXCLUDED.added_date, pwn_count=EXCLUDED.pwn_count, data_classes=EXCLUDED.data_classes, cached_at=now()`,
      [JSON.stringify(rows)],
    );
  },
  async breachesForDomains(domains) {
    if (!domains.length) return [];
    // DEV_SPEC §7.4 — тулгалт нь SQL, гадаад дуудлагагүй
    const { rows } = await q(
      `SELECT * FROM breaches WHERE lower(domain) = ANY($1::text[]) ORDER BY breach_date DESC NULLS LAST`,
      [domains.map((d) => d.toLowerCase())],
    );
    return rows.map((r: any) => ({
      id: r.id, domain: r.domain, breachDate: r.breach_date, addedDate: r.added_date, pwnCount: r.pwn_count, dataClasses: r.data_classes ?? [],
    }));
  },
};

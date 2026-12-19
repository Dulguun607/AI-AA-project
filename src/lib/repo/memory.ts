import "server-only";
import crypto from "crypto";
import type { Repo } from "./types";
import type { Account, Breach, HouseholdInvite, HouseholdMember, Subscription, User } from "../types";

// MOCK горим — процессын санах ойд хадгална. Зөвхөн локал хөгжүүлэлтэд.
interface Store {
  users: Map<string, User>;
  subs: Subscription[];
  accounts: Account[];
  breaches: Map<string, Breach>;
  breachesCachedAt: Date | null;
  audit: { userId: string | null; action: string; detail?: unknown; at: Date }[];
  invites: HouseholdInvite[];
  households: Set<string>;
  members: HouseholdMember[];
}
const g = globalThis as unknown as { __ulmurMem?: Store };
function s(): Store {
  if (!g.__ulmurMem) {
    g.__ulmurMem = { users: new Map(), subs: [], accounts: [], breaches: new Map(), breachesCachedAt: null, audit: [], invites: [], households: new Set(), members: [] };
  }
  return g.__ulmurMem;
}
const uuid = () => crypto.randomUUID();
const clone = <T>(x: T): T => structuredClone(x);

export const memoryRepo: Repo = {
  async upsertUser(u) {
    const existing = [...s().users.values()].find((x) => x.googleId === u.googleId);
    const now = new Date().toISOString();
    if (existing) {
      Object.assign(existing, { email: u.email, name: u.name, refreshToken: u.refreshToken, lastLoginAt: now });
      return clone(existing);
    }
    const user: User = { id: uuid(), ...u, reminderDays: 3, createdAt: now, lastLoginAt: now, householdPeerId: null };
    s().users.set(user.id, user);
    return clone(user);
  },
  async getUser(id) {
    const u = s().users.get(id);
    return u ? clone(u) : null;
  },
  async getUserByGoogleId(googleId) {
    const u = [...s().users.values()].find((x) => x.googleId === googleId);
    return u ? clone(u) : null;
  },
  async updateUser(id, p) {
    const u = s().users.get(id);
    if (u) Object.assign(u, Object.fromEntries(Object.entries(p).filter(([, v]) => v !== undefined)));
  },
  async deleteUser(id) {
    const st = s();
    st.users.delete(id);
    for (const u of st.users.values()) if (u.householdPeerId === id) u.householdPeerId = null; // ON DELETE SET NULL
    st.subs = st.subs.filter((x) => x.userId !== id);
    st.accounts = st.accounts.filter((x) => x.userId !== id);
    st.invites = (st.invites ?? []).filter((x) => x.inviterId !== id);
    st.members = (st.members ?? []).filter((x) => x.userId !== id); // ON DELETE CASCADE
  },
  async audit(userId, action, detail) {
    s().audit.push({ userId, action, detail, at: new Date() });
  },
  async countActionsSince(userId, action, since) {
    return s().audit.filter((a) => a.userId === userId && a.action === action && a.at >= since).length;
  },
  async listSubscriptions(userId) {
    return clone(s().subs.filter((x) => x.userId === userId));
  },
  async insertSubscription(userId, sub) {
    const row: Subscription = { ...sub, id: uuid(), userId, createdAt: new Date().toISOString() };
    s().subs.push(row);
    return clone(row);
  },
  async updateSubscription(userId, id, patch) {
    const row = s().subs.find((x) => x.id === id && x.userId === userId);
    if (!row) return null;
    Object.assign(row, Object.fromEntries(Object.entries(patch).filter(([, v]) => v !== undefined)));
    return clone(row);
  },
  async listAccounts(userId) {
    return clone(s().accounts.filter((x) => x.userId === userId).sort((a, b) => a.domain.localeCompare(b.domain)));
  },
  async upsertAccount(userId, a) {
    const row = s().accounts.find((x) => x.userId === userId && x.domain === a.domain);
    if (row) {
      row.serviceName = row.serviceName ?? a.serviceName;
      if (a.firstSeenAt && (!row.firstSeenAt || a.firstSeenAt < row.firstSeenAt)) row.firstSeenAt = a.firstSeenAt;
      if (a.lastEmailAt && (!row.lastEmailAt || a.lastEmailAt > row.lastEmailAt)) row.lastEmailAt = a.lastEmailAt;
      row.isActive = a.isActive;
      row.category = a.category ?? row.category;
      if (row.status !== "dismissed") row.status = a.status;
      return clone(row);
    }
    const created: Account = { ...a, id: uuid(), userId, subscriptionId: null, riskLevel: null };
    s().accounts.push(created);
    return clone(created);
  },
  async updateAccount(userId, id, p) {
    const row = s().accounts.find((x) => x.id === id && x.userId === userId);
    if (!row) return;
    if (p.riskLevel !== undefined) row.riskLevel = p.riskLevel;
    row.subscriptionId = p.subscriptionId ?? null;
    if (p.status !== undefined) row.status = p.status;
  },
  async getMembership(userId) {
    const m = (s().members ?? []).find((x) => x.userId === userId);
    return m ? clone(m) : null;
  },
  async listMembers(householdId) {
    return clone((s().members ?? []).filter((x) => x.householdId === householdId).sort((a, b) => a.joinedAt.localeCompare(b.joinedAt)));
  },
  async createHousehold() {
    const id = uuid();
    (s().households ??= new Set()).add(id);
    return id;
  },
  async addMember(householdId, userId, role) {
    const st = s();
    st.members ??= [];
    if (st.members.some((x) => x.userId === userId)) throw new Error("household_members_user_id_key"); // UNIQUE
    st.members.push({ householdId, userId, role, joinedAt: new Date().toISOString() });
  },
  async removeMember(householdId, userId) {
    const st = s();
    st.members = (st.members ?? []).filter((x) => !(x.householdId === householdId && x.userId === userId));
  },
  async setMemberRole(householdId, userId, role) {
    const m = (s().members ?? []).find((x) => x.householdId === householdId && x.userId === userId);
    if (m) m.role = role;
  },
  async deleteHousehold(householdId) {
    const st = s();
    st.households?.delete(householdId);
    st.members = (st.members ?? []).filter((x) => x.householdId !== householdId);
  },

  async createInvite(i) {
    const row: HouseholdInvite = { ...i, id: uuid(), status: "pending", createdAt: new Date().toISOString(), respondedAt: null, acceptedBy: null };
    (s().invites ??= []).push(row);
    return clone(row);
  },
  async getInvite(id) {
    const r = (s().invites ?? []).find((x) => x.id === id);
    return r ? clone(r) : null;
  },
  async getInviteByTokenHash(h) {
    const r = (s().invites ?? []).find((x) => x.tokenHash === h);
    return r ? clone(r) : null;
  },
  async listInvites(f) {
    return clone(
      (s().invites ?? [])
        .filter((x) => (!f.inviterId || x.inviterId === f.inviterId) && (!f.inviteeEmail || x.inviteeEmail.toLowerCase() === f.inviteeEmail.toLowerCase()) && (!f.status || x.status === f.status))
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    );
  },
  async updateInvite(id, p) {
    const r = (s().invites ?? []).find((x) => x.id === id);
    if (!r) return;
    r.status = p.status;
    r.respondedAt = new Date().toISOString();
    if (p.acceptedBy !== undefined) r.acceptedBy = p.acceptedBy;
  },
  async breachesCachedAt() {
    return s().breachesCachedAt;
  },
  async replaceBreaches(list) {
    const st = s();
    for (const b of list) st.breaches.set(b.id, b);
    st.breachesCachedAt = new Date();
  },
  async breachesForDomains(domains) {
    const set = new Set(domains.map((d) => d.toLowerCase()));
    return [...s().breaches.values()]
      .filter((b) => b.domain && set.has(b.domain.toLowerCase()))
      .sort((a, b) => (b.breachDate ?? "").localeCompare(a.breachDate ?? ""));
  },
};

import type { Account, Breach, HouseholdInvite, HouseholdMember, HouseholdRole, InviteStatus, NewAccount, NewSubscription, Subscription, User } from "../types";

export type AuditAction =
  | "login" | "consent" | "scan_start" | "scan_end" | "delete_all" | "disconnect" | "admin_read" | "export"
  | "family_invite" | "family_revoke" | "family_accept" | "family_decline" | "family_unlink";

export interface Repo {
  upsertUser(u: { googleId: string; email: string; name: string | null; refreshToken: string }): Promise<User>;
  getUser(id: string): Promise<User | null>;
  getUserByGoogleId(googleId: string): Promise<User | null>;
  updateUser(id: string, patch: Partial<Pick<User, "refreshToken" | "reminderDays" | "lastLoginAt" | "householdPeerId">>): Promise<void>;
  deleteUser(id: string): Promise<void>;

  audit(userId: string | null, action: AuditAction, detail?: Record<string, unknown>): Promise<void>;
  countActionsSince(userId: string, action: AuditAction, since: Date): Promise<number>;

  listSubscriptions(userId: string): Promise<Subscription[]>;
  insertSubscription(userId: string, s: NewSubscription): Promise<Subscription>;
  updateSubscription(userId: string, id: string, patch: Partial<NewSubscription>): Promise<Subscription | null>;

  listAccounts(userId: string): Promise<import("../types").Account[]>;
  upsertAccount(userId: string, a: NewAccount): Promise<Account>;
  updateAccount(userId: string, id: string, patch: Partial<Pick<Account, "riskLevel" | "subscriptionId" | "status">>): Promise<void>;

  getMembership(userId: string): Promise<HouseholdMember | null>;
  listMembers(householdId: string): Promise<HouseholdMember[]>;
  createHousehold(createdBy: string): Promise<string>;
  addMember(householdId: string, userId: string, role: HouseholdRole): Promise<void>;
  removeMember(householdId: string, userId: string): Promise<void>;
  setMemberRole(householdId: string, userId: string, role: HouseholdRole): Promise<void>;
  deleteHousehold(householdId: string): Promise<void>;

  createInvite(i: { inviterId: string; inviteeEmail: string; tokenHash: string; expiresAt: string }): Promise<HouseholdInvite>;
  getInvite(id: string): Promise<HouseholdInvite | null>;
  getInviteByTokenHash(tokenHash: string): Promise<HouseholdInvite | null>;
  listInvites(f: { inviterId?: string; inviteeEmail?: string; status?: InviteStatus }): Promise<HouseholdInvite[]>;
  updateInvite(id: string, p: { status: InviteStatus; acceptedBy?: string | null }): Promise<void>;

  breachesCachedAt(): Promise<Date | null>;
  replaceBreaches(b: Breach[]): Promise<void>;
  breachesForDomains(domains: string[]): Promise<Breach[]>;
}

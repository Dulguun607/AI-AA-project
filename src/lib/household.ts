import "server-only";
import crypto from "crypto";
import { repo } from "./repo";
import { appUrl } from "./env";
import { randomToken } from "./crypto";
import { HttpError } from "./session";
import { inviteEmail, mailConfigured, sendMail } from "./mailer";
import type { FamilyMembersResponse, HouseholdInvite, User } from "./types";

// FR-29 — олон гишүүнтэй гэр бүл. Гишүүнийг урилгаар нэмнэ.
// Урилгыг хүлээн авагч ЗААВАЛ тухайн Gmail хаягаараа Google-ээр нэвтэрч батална — имэйлийн эзэн гэдгээ нотолно.
export const MAX_MEMBERS = 6; // Spotify / YouTube / Google One / Apple гэр бүлийн багцын хязгаар
export const INVITE_TTL_DAYS = 7;
export const DAILY_INVITE_LIMIT = 10; // бусдын хаяг руу спам явуулахаас сэргийлнэ

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export const normEmail = (e: string) => e.trim().toLowerCase();
export const hashToken = (t: string) => crypto.createHash("sha256").update(t).digest("hex");
const isExpired = (i: HouseholdInvite) => Date.parse(i.expiresAt) < Date.now();
const live = (i: HouseholdInvite) => i.status === "pending" && !isExpired(i);

/** Хэрэглэгчийн гэр бүл: 2+ гишүүнтэй үед л гэр бүл гэж тооцно */
export async function householdOf(user: User) {
  const r = repo();
  const me = await r.getMembership(user.id);
  if (!me) return null;
  const members = await r.listMembers(me.householdId);
  if (members.length < 2) return null;
  return { id: me.householdId, role: me.role, members };
}

export async function membersView(user: User): Promise<FamilyMembersResponse> {
  const r = repo();
  const [hh, mine, incoming] = await Promise.all([
    householdOf(user),
    r.listInvites({ inviterId: user.id, status: "pending" }),
    r.listInvites({ inviteeEmail: normEmail(user.email), status: "pending" }),
  ]);
  const members = hh
    ? (await Promise.all(hh.members.map(async (m) => {
        const u = m.userId === user.id ? user : await r.getUser(m.userId);
        return u ? { userId: m.userId, email: u.email, role: m.role, isMe: m.userId === user.id, joinedAt: m.joinedAt } : null;
      }))).filter((x): x is NonNullable<typeof x> => !!x)
    : [];
  members.sort((a, b) => (a.role === "owner" ? -1 : b.role === "owner" ? 1 : 0) || a.joinedAt.localeCompare(b.joinedAt));
  const inc = await Promise.all(
    incoming.filter(live).map(async (i) => {
      const inviter = await r.getUser(i.inviterId);
      return inviter ? { id: i.id, inviterEmail: inviter.email, createdAt: i.createdAt, expiresAt: i.expiresAt } : null;
    }),
  );
  const outgoing = mine.filter(live).map((o) => ({ id: o.id, email: o.inviteeEmail, createdAt: o.createdAt, expiresAt: o.expiresAt }));
  return {
    me: user.email,
    household: hh ? { members, isOwner: hh.role === "owner", maxMembers: MAX_MEMBERS } : null,
    outgoing,
    incoming: inc.filter((x): x is NonNullable<typeof x> => !!x),
    canInvite: (hh ? hh.members.length : 1) + outgoing.length < MAX_MEMBERS,
    maxMembers: MAX_MEMBERS,
    mailConfigured: mailConfigured(),
  };
}

export async function createInvite(user: User, rawEmail: string): Promise<{ sent: boolean; link: string; email: string }> {
  const r = repo();
  const email = normEmail(String(rawEmail ?? ""));
  if (!EMAIL_RE.test(email)) throw new HttpError(400, "Имэйл хаяг буруу байна");
  if (email === normEmail(user.email)) throw new HttpError(400, "Өөрийгөө урих боломжгүй");

  const hh = await householdOf(user);
  if (hh) {
    const emails = await Promise.all(hh.members.map(async (m) => normEmail((await r.getUser(m.userId))?.email ?? "")));
    if (emails.includes(email)) throw new HttpError(409, "Энэ хүн аль хэдийн гэр бүлийн гишүүн");
  }
  const pending = (await r.listInvites({ inviterId: user.id, status: "pending" })).filter(live);
  const others = pending.filter((p) => normEmail(p.inviteeEmail) !== email);
  if ((hh ? hh.members.length : 1) + others.length >= MAX_MEMBERS) {
    throw new HttpError(409, `Гэр бүл ${MAX_MEMBERS} гишүүнээс хэтрэхгүй`);
  }

  const since = new Date(Date.now() - 24 * 3600_000);
  if ((await r.countActionsSince(user.id, "family_invite", since)) >= DAILY_INVITE_LIMIT) {
    throw new HttpError(429, `Өдөрт ${DAILY_INVITE_LIMIT}-аас олон урилга илгээх боломжгүй`);
  }

  // Нэг хүн рүү нэг л идэвхтэй урилга — өмнөхийг цуцална
  for (const old of pending) if (normEmail(old.inviteeEmail) === email) await r.updateInvite(old.id, { status: "revoked" });

  const token = randomToken(32);
  const expiresAt = new Date(Date.now() + INVITE_TTL_DAYS * 86_400_000).toISOString();
  await r.createInvite({ inviterId: user.id, inviteeEmail: email, tokenHash: hashToken(token), expiresAt });
  const link = `${appUrl()}/family/accept?token=${encodeURIComponent(token)}`;

  const res = await sendMail({ to: email, ...inviteEmail({ inviterName: user.name, inviterEmail: user.email, link, expiresAt }) });
  // audit-д хүлээн авагчийн имэйлийг бичихгүй
  await r.audit(user.id, "family_invite", { sent: res.sent });
  return { sent: res.sent, link, email };
}

export async function revokeInvite(user: User, id: string) {
  const r = repo();
  const inv = await r.getInvite(id);
  if (!inv || inv.inviterId !== user.id) throw new HttpError(404, "Урилга олдсонгүй");
  if (inv.status === "pending") await r.updateInvite(id, { status: "revoked" });
  await r.audit(user.id, "family_revoke");
}

export type LookupResult =
  | { state: "invalid" }
  | { state: "expired" | "used"; inviterEmail: string }
  | { state: "ok"; inviterEmail: string; inviterName: string | null; inviteeEmail: string; expiresAt: string; memberCount: number };

/** Токеноор урилгыг харах. Гишүүдийн имэйл харагдахгүй — зөвхөн урьсан хүн ба гишүүдийн тоо. */
export async function lookupInvite(token: string): Promise<LookupResult> {
  if (!token) return { state: "invalid" };
  const r = repo();
  const inv = await r.getInviteByTokenHash(hashToken(token));
  if (!inv) return { state: "invalid" };
  const inviter = await r.getUser(inv.inviterId);
  if (!inviter) return { state: "invalid" };
  if (inv.status !== "pending") return { state: "used", inviterEmail: inviter.email };
  if (isExpired(inv)) return { state: "expired", inviterEmail: inviter.email };
  const hh = await householdOf(inviter);
  return {
    state: "ok", inviterEmail: inviter.email, inviterName: inviter.name, inviteeEmail: inv.inviteeEmail,
    expiresAt: inv.expiresAt, memberCount: hh ? hh.members.length : 1,
  };
}

export async function respondInvite(user: User, ref: { token?: string; inviteId?: string }, action: "accept" | "decline") {
  const r = repo();
  const inv = ref.token ? await r.getInviteByTokenHash(hashToken(ref.token)) : ref.inviteId ? await r.getInvite(ref.inviteId) : null;
  if (!inv) throw new HttpError(404, "Урилга олдсонгүй");
  // Имэйлийн эзэн гэдгээ нотлох: нэвтэрсэн Google акаунтын имэйл урилгын хаягтай яг таарах ёстой
  if (normEmail(inv.inviteeEmail) !== normEmail(user.email)) {
    throw new HttpError(403, `Энэ урилга ${inv.inviteeEmail} хаяг руу илгээгдсэн. Тэр хаягаараа нэвтэрнэ үү.`);
  }
  if (!live(inv)) throw new HttpError(410, isExpired(inv) ? "Урилгын хугацаа дууссан" : "Урилга аль хэдийн ашиглагдсан");

  if (action === "decline") {
    await r.updateInvite(inv.id, { status: "declined" });
    await r.audit(user.id, "family_decline");
    return;
  }

  const inviter = await r.getUser(inv.inviterId);
  if (!inviter || inviter.id === user.id) throw new HttpError(404, "Урилга олдсонгүй");
  if (await r.getMembership(user.id)) {
    // 1 гишүүнтэй үлдсэн "хоосон" гэр бүл бол цэвэрлээд үргэлжилнэ
    if (await householdOf(user)) throw new HttpError(409, "Та өөр гэр бүлд байна. Эхлээд тэндээсээ гарна уу.");
    const m = (await r.getMembership(user.id))!;
    await r.deleteHousehold(m.householdId);
  }

  // Урьсан хүний ОДООГИЙН гэр бүлд нэгдэнэ. Байхгүй бол шинээр үүсгэнэ.
  let inviterM = await r.getMembership(inviter.id);
  if (!inviterM) {
    const hid = await r.createHousehold(inviter.id);
    await r.addMember(hid, inviter.id, "owner");
    inviterM = { householdId: hid, userId: inviter.id, role: "owner", joinedAt: new Date().toISOString() };
  }
  const count = (await r.listMembers(inviterM.householdId)).length;
  if (count >= MAX_MEMBERS) throw new HttpError(409, `Гэр бүл дүүрсэн (${MAX_MEMBERS} гишүүн)`);
  await r.addMember(inviterM.householdId, user.id, "member");

  await r.updateInvite(inv.id, { status: "accepted", acceptedBy: user.id });
  for (const other of await r.listInvites({ inviteeEmail: normEmail(user.email), status: "pending" })) {
    if (other.id !== inv.id) await r.updateInvite(other.id, { status: "revoked" });
  }
  await r.audit(user.id, "family_accept");
  await r.audit(inviter.id, "family_accept");
}

/** 2-оос цөөн гишүүн үлдвэл гэр бүлийг татан буулгана. Эзэмшигч гарвал хамгийн эрт нэгдсэн нь эзэмшигч болно. */
async function afterRemoval(householdId: string) {
  const r = repo();
  const rest = await r.listMembers(householdId);
  if (rest.length < 2) {
    await r.deleteHousehold(householdId);
    return;
  }
  if (!rest.some((m) => m.role === "owner")) await r.setMemberRole(householdId, rest[0].userId, "owner");
}

/** Гэр бүлээс гарах */
export async function leaveHousehold(user: User) {
  const r = repo();
  const m = await r.getMembership(user.id);
  if (!m) return;
  await r.removeMember(m.householdId, user.id);
  await afterRemoval(m.householdId);
  await r.audit(user.id, "family_unlink");
}

/** Эзэмшигч гишүүн хасах */
export async function removeMember(owner: User, targetUserId: string) {
  const r = repo();
  const me = await r.getMembership(owner.id);
  if (!me || me.role !== "owner") throw new HttpError(403, "Зөвхөн гэр бүлийн эзэмшигч гишүүн хасна");
  if (targetUserId === owner.id) throw new HttpError(400, "Өөрийгөө хасах бол «Гэр бүлээс гарах»-ыг ашиглана уу");
  const target = await r.getMembership(targetUserId);
  if (!target || target.householdId !== me.householdId) throw new HttpError(404, "Гишүүн олдсонгүй");
  await r.removeMember(me.householdId, targetUserId);
  await afterRemoval(me.householdId);
  await r.audit(owner.id, "family_unlink", { removed: true });
}

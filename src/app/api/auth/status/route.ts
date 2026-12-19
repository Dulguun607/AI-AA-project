import { isMock } from "@/lib/env";
import { tokenValid } from "@/lib/google";
import { currentUser } from "@/lib/session";
import { repo } from "@/lib/repo";
import { DAILY_SCAN_LIMIT, scansToday } from "@/lib/scan";

export const dynamic = "force-dynamic";

// FR-03 — холболтын төлөв
export async function GET() {
  const user = await currentUser();
  if (!user) return Response.json({ loggedIn: false, mock: isMock() });
  const [valid, subs, accounts, used] = await Promise.all([
    isMock() ? Promise.resolve(true) : tokenValid(user),
    repo().listSubscriptions(user.id),
    repo().listAccounts(user.id),
    scansToday(user.id),
  ]);
  return Response.json({
    loggedIn: true,
    mock: isMock(),
    email: user.email,
    name: user.name,
    connectedAt: user.createdAt,
    tokenValid: valid,
    reminderDays: user.reminderDays,
    counts: { subscriptions: subs.filter((s) => s.status !== "dismissed").length, accounts: accounts.length },
    scans: { used, limit: isMock() ? 20 : DAILY_SCAN_LIMIT },
  });
}

import { requireUser, jsonError } from "@/lib/session";
import { repo } from "@/lib/repo";

export const dynamic = "force-dynamic";

// Миний бүх өгөгдлийг татах. refresh_token хэзээ ч гарахгүй.
export async function GET() {
  try {
    const user = await requireUser();
    const r = repo();
    const [subscriptions, accounts] = await Promise.all([r.listSubscriptions(user.id), r.listAccounts(user.id)]);
    await r.audit(user.id, "export");
    const body = {
      exportedAt: new Date().toISOString(),
      user: { email: user.email, name: user.name, reminderDays: user.reminderDays, createdAt: user.createdAt },
      subscriptions: subscriptions.map(({ userId, ...s }) => s),
      accounts: accounts.map(({ userId, ...a }) => a),
    };
    return new Response(JSON.stringify(body, null, 2), {
      headers: { "Content-Type": "application/json; charset=utf-8", "Content-Disposition": 'attachment; filename="ul-mur-data.json"' },
    });
  } catch (e) {
    return jsonError(e);
  }
}

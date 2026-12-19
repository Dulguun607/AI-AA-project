// FR-29 нөөц арга — урилгын урсгал ажиллахгүй үед гараар гэр бүлд нэмэх.
// Нэмэх:  DATABASE_URL=... npm run household:link -- owner@gmail.com member1@gmail.com [member2@gmail.com ...]
//         Эхний хүний гэр бүлд бусдыг нэмнэ (байхгүй бол үүсгэнэ, эхний хүн эзэмшигч).
// Гаргах: DATABASE_URL=... npm run household:link -- --unlink member@gmail.com
import pg from "pg";

const MAX_MEMBERS = 6;
const url = process.env.DATABASE_URL;
if (!url) { console.error("DATABASE_URL тохируулаагүй."); process.exit(1); }
const args = process.argv.slice(2).map((a) => a.trim().toLowerCase());
const client = new pg.Client({ connectionString: url, ssl: /localhost|127\.0\.0\.1|sslmode=disable/.test(url) ? false : { rejectUnauthorized: false } });
await client.connect();

const userByEmail = async (email) => (await client.query(`SELECT id, email FROM users WHERE lower(email)=$1`, [email])).rows[0];
const membership = async (userId) => (await client.query(`SELECT * FROM household_members WHERE user_id=$1`, [userId])).rows[0];

try {
  await client.query("BEGIN");
  if (args[0] === "--unlink") {
    const u = await userByEmail(args[1] ?? "");
    if (!u) throw new Error("Хэрэглэгч олдсонгүй");
    const m = await membership(u.id);
    if (!m) throw new Error(`${u.email} гэр бүлд байхгүй`);
    await client.query(`DELETE FROM household_members WHERE user_id=$1`, [u.id]);
    const rest = (await client.query(`SELECT * FROM household_members WHERE household_id=$1 ORDER BY joined_at`, [m.household_id])).rows;
    if (rest.length < 2) await client.query(`DELETE FROM households WHERE id=$1`, [m.household_id]);
    else if (!rest.some((x) => x.role === "owner")) await client.query(`UPDATE household_members SET role='owner' WHERE household_id=$1 AND user_id=$2`, [m.household_id, rest[0].user_id]);
    console.log(`Гаргав: ${u.email}${rest.length < 2 ? " (гэр бүл татан буугдав)" : ""}`);
  } else {
    if (args.length < 2) throw new Error("Дор хаяж хоёр имэйл өгнө үү");
    const users = [];
    for (const e of args) {
      const u = await userByEmail(e);
      if (!u) throw new Error(`${e} олдсонгүй. Эхлээд Gmail-ээ холбосон байх ёстой.`);
      users.push(u);
    }
    const [owner, ...rest] = users;
    let hm = await membership(owner.id);
    if (!hm) {
      const { rows } = await client.query(`INSERT INTO households (created_by) VALUES ($1) RETURNING id`, [owner.id]);
      await client.query(`INSERT INTO household_members (household_id, user_id, role) VALUES ($1,$2,'owner')`, [rows[0].id, owner.id]);
      hm = { household_id: rows[0].id };
    }
    for (const u of rest) {
      const m = await membership(u.id);
      if (m?.household_id === hm.household_id) { console.log(`${u.email} аль хэдийн гишүүн`); continue; }
      if (m) throw new Error(`${u.email} өөр гэр бүлд байна. Эхлээд --unlink хийнэ үү.`);
      const n = Number((await client.query(`SELECT count(*) FROM household_members WHERE household_id=$1`, [hm.household_id])).rows[0].count);
      if (n >= MAX_MEMBERS) throw new Error(`Гэр бүл дүүрсэн (${MAX_MEMBERS})`);
      await client.query(`INSERT INTO household_members (household_id, user_id, role) VALUES ($1,$2,'member')`, [hm.household_id, u.id]);
      console.log(`Нэмэв: ${u.email} → ${owner.email}-ийн гэр бүл`);
    }
  }
  await client.query("COMMIT");
} catch (e) {
  await client.query("ROLLBACK");
  console.error(e.message);
  process.exitCode = 1;
} finally {
  await client.end();
}

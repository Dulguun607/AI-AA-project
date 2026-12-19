// DATABASE_URL-д schema.sql-ийг ажиллуулна. Ашиглах: npm run db:init
import { readFileSync } from "node:fs";
import pg from "pg";

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_URL тохируулаагүй байна (.env.local эсвэл орчны хувьсагч).");
  process.exit(1);
}
const sql = readFileSync(new URL("../db/schema.sql", import.meta.url), "utf8");
const client = new pg.Client({ connectionString: url, ssl: /localhost|127\.0\.0\.1|sslmode=disable/.test(url) ? false : { rejectUnauthorized: false } });
await client.connect();
await client.query(sql);
await client.end();
console.log("Схем үүслээ.");

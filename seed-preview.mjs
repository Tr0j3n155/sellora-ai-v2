import { createHash, createHmac, randomBytes } from "node:crypto";
import postgres from "postgres";

const url = process.env.DATABASE_URL;
const secret = process.env.SESSION_SECRET;
const sql = postgres(url, { max: 1, prepare: false });
const sha = (v) => createHash("sha256").update(v).digest("hex");

const raw = randomBytes(24).toString("base64url");
const token = `${raw}.${createHmac("sha256", secret).update(raw).digest("base64url")}`;

const [user] = await sql`insert into users (name, email, password_hash) values ('Mohamed Aymn','preview@example.com','x') returning id`;
const [ws] = await sql`insert into workspaces (name, slug, currency, timezone, enabled_modules, created_by)
  values ('Sellora Studio','demo','EGP','Africa/Cairo','["marketing","sales","crm","ai"]'::jsonb, ${user.id}) returning id, slug`;
await sql`insert into workspace_members (workspace_id, user_id, role) values (${ws.id}, ${user.id}, 'owner')`;
await sql`insert into brands (workspace_id, name, is_default, audience) values (${ws.id}, 'Sellora Studio', true, 'Small businesses in MENA')`;
await sql`insert into products (workspace_id, name, sku, price_amount, currency, status) values
  (${ws.id},'Linen shirt','SH-001',1250.00,'EGP','active'),
  (${ws.id},'Ceramic mug','MG-004',320.00,'EGP','active'),
  (${ws.id},'Leather tote','TG-002',2900.00,'EGP','draft')`;
await sql`insert into orders (workspace_id, order_number, status, payment_status, subtotal_amount, total_amount, currency) values
  (${ws.id},'SO-2026-00041','confirmed','paid',1570.00,1570.00,'EGP'),
  (${ws.id},'SO-2026-00042','pending','unpaid',320.00,320.00,'EGP')`;
await sql`insert into content_items (workspace_id, title, body, status) values
  (${ws.id},'Winter drop teaser','Three fabrics, one drop. Thursday.','draft'),
  (${ws.id},'Behind the workshop','How the linen gets cut and sewn.','scheduled')`;
const items = await sql`select id from content_items where workspace_id = ${ws.id}`;
await sql`insert into content_destinations (workspace_id, content_item_id, platform, scheduled_for, status, idempotency_key) values
  (${ws.id}, ${items[0].id}, 'instagram', now() + interval '1 day', 'scheduled', 'idem-a'),
  (${ws.id}, ${items[1].id}, 'facebook', now() + interval '3 days', 'scheduled', 'idem-b')`;
await sql`insert into conversations (workspace_id, channel, subject, status, last_message_at, unread_count) values
  (${ws.id},'whatsapp','Order SO-2026-00041','open', now(), 2),
  (${ws.id},'instagram','Sizing question','open', now() - interval '2 hours', 0)`;
await sql`insert into ad_campaigns (workspace_id, name, objective, status, budget_amount, budget_currency, starts_at) values
  (${ws.id},'Ramadan gifting','sales','draft',5000.00,'EGP', now() + interval '10 days')`;
await sql`insert into media_assets (workspace_id, file_name, mime_type, byte_size, storage_path) values
  (${ws.id},'studio-hero.jpg','image/jpeg',482000,'demo/studio-hero.jpg')`;
await sql`insert into sessions (user_id, token_hash, expires_at, active_workspace_id) values
  (${user.id}, ${sha(token)}, now() + interval '7 days', ${ws.id})`;
console.log(JSON.stringify({ slug: ws.slug, token }));
await sql.end();

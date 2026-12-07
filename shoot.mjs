import { chromium } from "playwright";
import { readFileSync } from "node:fs";

const token = JSON.parse(readFileSync("/tmp/seed.json", "utf8")).token;
const base = "http://127.0.0.1:3215";
const pages = [
  ["overview", "/app/demo", /overview|Business/i],
  ["command", "/app/demo/command", /command/i],
  ["content", "/app/demo/content", /content/i],
  ["calendar", "/app/demo/calendar", /calendar/i],
  ["inbox", "/app/demo/inbox", /inbox/i],
  ["products", "/app/demo/products", /products/i],
  ["orders", "/app/demo/orders", /orders/i],
  ["ads", "/app/demo/ads", /ads/i],
  ["media", "/app/demo/media", /media/i],
  ["brands", "/app/demo/brands", /brands/i],
  ["team", "/app/demo/team", /team/i],
  ["settings", "/app/demo/settings", /settings/i],
  ["landing", "/", /sellora/i],
  ["login", "/login", /sign in|email/i],
];

const broken = (text) => /couldn.t load|Application error|Internal Server Error/i.test(text);

const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
await context.addCookies([{ name: "sellora_session", value: token, domain: "127.0.0.1", path: "/" }]);
const page = await context.newPage();

for (const [name, path, expected] of pages) {
  let ok = false;
  for (let attempt = 0; attempt < 4 && !ok; attempt += 1) {
    await page.goto(base + path, { waitUntil: "networkidle" }).catch(() => {});
    await page.waitForTimeout(350);
    const text = await page.locator("body").innerText().catch(() => "");
    ok = !broken(text) && expected.test(text);
    if (!ok) await page.waitForTimeout(700);
  }
  await page.screenshot({ path: `/downloads/shots/${name}.png`, fullPage: false });
  console.log(`${name}: ${ok ? "ok" : "STILL BROKEN"}`);
}

await browser.close();

import { chromium } from "playwright";
const browser = await chromium.launch();
const ctx = await browser.newContext({
  viewport: { width: 1440, height: 900 },
  deviceScaleFactor: 2,
});
const page = await ctx.newPage();
page.on("pageerror", (e) => console.log("[pageerror]", e.message));
await page.goto("http://localhost:4242", {
  waitUntil: "networkidle",
  timeout: 60000,
});
await page.waitForTimeout(1500);
await page.screenshot({ path: "screenshots/hero.png" });
console.log("✓ hero");
for (const id of ["feed-calc", "shop", "atelier"]) {
  await page.evaluate((i) => {
    document.getElementById(i)?.scrollIntoView({ behavior: "instant", block: "start" });
  }, id);
  await page.waitForTimeout(900);
  await page.screenshot({ path: `screenshots/${id}.png` });
  console.log(`✓ ${id}`);
}
// Add an item to test cart drawer
await page.evaluate(() => {
  document.getElementById("shop")?.scrollIntoView({ behavior: "instant", block: "start" });
});
await page.waitForTimeout(500);
const firstAdd = page.locator("button[aria-label*='Add']").first();
if (await firstAdd.count()) {
  await firstAdd.click({ force: true });
  await page.waitForTimeout(700);
  await page.screenshot({ path: "screenshots/cart.png" });
  console.log("✓ cart");
}
await browser.close();

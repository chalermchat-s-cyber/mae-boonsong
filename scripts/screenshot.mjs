import { chromium } from "playwright";
import { mkdir } from "node:fs/promises";

const URL = process.env.URL ?? "http://localhost:4242";
const OUT = "screenshots";

await mkdir(OUT, { recursive: true });

const browser = await chromium.launch();
const context = await browser.newContext({
  viewport: { width: 1440, height: 900 },
  deviceScaleFactor: 2,
  reducedMotion: "reduce",
});
const page = await context.newPage();
page.on("pageerror", (e) => console.log("[pageerror]", e.message));
page.on("console", (m) => {
  if (m.type() === "error") console.log("[console error]", m.text());
});

console.log("→ goto", URL);
await page.goto(URL, { waitUntil: "networkidle", timeout: 60000 });
await page.waitForTimeout(800);

console.log("→ desktop full");
await page.screenshot({ path: `${OUT}/01-desktop-full.png`, fullPage: true });

console.log("→ desktop viewport (hero)");
await page.screenshot({ path: `${OUT}/02-desktop-hero.png`, fullPage: false });

const sections = ["features", "pricing", "faq"];
for (const id of sections) {
  const handle = await page.$(`#${id}`);
  if (!handle) {
    console.log("  - missing #" + id);
    continue;
  }
  await handle.scrollIntoViewIfNeeded();
  await page.waitForTimeout(400);
  const box = await handle.boundingBox();
  if (box) {
    await page.screenshot({
      path: `${OUT}/section-${id}.png`,
      clip: {
        x: 0,
        y: Math.max(0, box.y - 80),
        width: 1440,
        height: Math.min(1100, box.height + 160),
      },
    });
    console.log("  - section-" + id);
  }
}

// Mobile
const mobile = await browser.newContext({
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 2,
  reducedMotion: "reduce",
});
const mp = await mobile.newPage();
await mp.goto(URL, { waitUntil: "networkidle", timeout: 60000 });
await mp.waitForTimeout(600);
await mp.screenshot({ path: `${OUT}/03-mobile-full.png`, fullPage: true });
await mp.screenshot({ path: `${OUT}/04-mobile-hero.png`, fullPage: false });
console.log("→ mobile done");

await browser.close();
console.log("✓ all screenshots saved to ./" + OUT);

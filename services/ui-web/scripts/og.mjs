// Renders og/og.svg to public/og.png, the 1200×630 image link previews show. Run it after changing
// the SVG and commit the PNG: the build only copies it.
import { chromium } from "@playwright/test";
import { fileURLToPath } from "node:url";

const svg = fileURLToPath(new URL("../og/og.svg", import.meta.url));
const png = fileURLToPath(new URL("../public/og.png", import.meta.url));

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.goto(`file://${svg}`);
// The wordmark's font loads from a file; without waiting, the PNG can catch the fallback font.
await page.evaluate(() => document.fonts.ready);
await page.screenshot({ path: png });
await browser.close();

// Checks the pages at a phone's width: nothing runs off the side, the page scrolls as a whole, and
// a Learn step's Run works from there.
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test.use({ viewport: { width: 390, height: 664 }, isMobile: true, hasTouch: true });

const PAGES = ["/", "/learn/value-semantics/copies/mutable-copies/", "/learn/value-semantics/ref/ref-boxes/", "/examples/word-frequency/", "/playground", "/download"];

for (const path of PAGES) {
  test(`${path} fits a phone's width`, async ({ page }) => {
    await page.goto(path);
    await page.locator(".cm-content, h1").first().waitFor();
    const { scroll, client } = await page.evaluate(() => ({
      scroll: document.documentElement.scrollWidth,
      client: document.documentElement.clientWidth,
    }));
    expect(scroll).toBe(client);
    const r = await new AxeBuilder({ page }).analyze();
    expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
  });
}

test("a Learn step scrolls as a page and runs on a phone", async ({ page }) => {
  await page.goto(PAGES[1]);
  expect(await page.evaluate(() => document.documentElement.scrollHeight > innerHeight)).toBe(true);
  await page.getByRole("button", { name: "Run", exact: true }).click();
  await expect(page.getByText("error[E0501]")).toBeVisible({ timeout: 30_000 });
});

test("the header's GitHub link keeps its name on a phone", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("link", { name: "GitHub" })).toBeVisible();
});

test("Learn and Examples link straight to their first page", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Menu" }).click();
  const nav = page.getByRole("navigation", { name: "Main" });
  await expect(nav.getByRole("link", { name: "Learn" })).toHaveAttribute("href", /^\/learn\/.+/);
  await expect(nav.getByRole("link", { name: "Examples" })).toHaveAttribute("href", /^\/examples\/.+/);
});

test("on a phone the pages are behind the menu, which opens and closes", async ({ page }) => {
  await page.goto("/");
  const menu = page.getByRole("button", { name: "Menu" });
  const download = page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Download" });
  await expect(download).toBeHidden();
  await menu.click();
  await expect(menu).toHaveAttribute("aria-expanded", "true");
  await page.keyboard.press("Escape");
  await expect(download).toBeHidden();
  await expect(menu).toBeFocused();
  await menu.click();
  await download.click();
  await expect(page).toHaveURL(/\/download\/?$/);
});

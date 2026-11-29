// Browser tests for link previews: every kind of page carries absolute Open Graph URLs, and the
// image they name is served.
import { expect, test } from "@playwright/test";

const PAGES = ["/", "/learn/arrays-strings-and-tuples/arrays/array-literals/", "/examples/hello-world/", "/playground", "/download"];

test("every kind of page has a description and absolute preview URLs", async ({ page }) => {
  for (const path of PAGES) {
    await page.goto(path);
    const meta = (key: string) => page.locator(`meta[property="${key}"]`);
    await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", /\S/);
    await expect(meta("og:title")).toHaveAttribute("content", await page.title());
    await expect(meta("og:url")).toHaveAttribute("content", /^https:\/\/lugha-lang\.org\//);
    await expect(meta("og:image")).toHaveAttribute("content", "https://lugha-lang.org/og.png");
  }
});

test("the preview image is served", async ({ request }) => {
  const res = await request.get("/og.png");
  expect(res.status()).toBe(200);
  expect(res.headers()["content-type"]).toBe("image/png");
});

// Browser tests for the Download page: reaching it from the header, switching system, copying a
// command, and the page without JavaScript.
import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";

const release = readFileSync(new URL("../../../../content/download/release.toml", import.meta.url), "utf8");
const version = /^version = "(.+)"$/m.exec(release)?.[1] ?? "";

test("every page's header leads to Download", async ({ page }) => {
  for (const path of ["/", "/examples/word-frequency/", "/playground"]) {
    await page.goto(path);
    await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Download" }).click();
    await expect(page).toHaveURL(/\/download\/?$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Download lughac");
  }
  await expect(page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Download" })).toHaveAttribute("aria-current", "page");
});

test("switching system changes the download, install and notes", async ({ page }) => {
  await page.goto("/download");
  await page.getByRole("button", { name: "Linux x86-64" }).click();
  const get = page.getByRole("link", { name: "Download for Linux x86-64" });
  await expect(get).toHaveAttribute("href", `https://github.com/lugha-lang/lugha/releases/download/v${version}/lughac-${version}-x86_64-unknown-linux-gnu.tar.gz`);
  await expect(page.getByRole("heading", { name: "Also needed" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Not signed yet" })).toHaveCount(0);

  await page.getByRole("button", { name: "Mac" }).click();
  await expect(page.getByRole("button", { name: "Mac" })).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("link", { name: "Download for Mac" })).toHaveAttribute("href", /aarch64-apple-darwin\.tar\.gz$/);
  await expect(page.getByText("shasum -a 256 --ignore-missing -c SHA256SUMS")).toBeVisible();
  await expect(page.getByText(`xattr -dr com.apple.quarantine lughac-${version}-aarch64-apple-darwin`)).toBeVisible();

  await page.getByRole("button", { name: "Windows x64" }).click();
  await expect(page.getByText("Get-ChildItem -Recurse | Unblock-File")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Also needed" })).toHaveCount(0);
  await expect(page.getByText("If Smart App Control is on, lughac won't run at all.")).toBeVisible();
  await expect(page.getByText(`gh attestation verify lughac-${version}-x86_64-pc-windows-msvc.zip -R lugha-lang/lugha`)).toBeVisible();
});

test("Copy copies exactly the command", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/download");
  await page.getByRole("button", { name: "Windows x64" }).click();
  const button = page.getByRole("button", { name: "Copy Get-ChildItem -Recurse | Unblock-File" });
  await button.click();
  await expect(button).toHaveText("Copied");
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe("Get-ChildItem -Recurse | Unblock-File");
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("the page shows Linux x86-64 and every download", async ({ page }) => {
    await page.goto("/download");
    await expect(page.getByRole("link", { name: "Download for Linux x86-64" })).toBeVisible();
    await expect(page.locator("tbody tr")).toHaveCount(5);
  });
});

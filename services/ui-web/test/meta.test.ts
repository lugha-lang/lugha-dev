// Checks the link-preview tags every page carries, and the image they point at.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { metaTags } from "../src/lib/meta";

const SITE = new URL("https://lugha-lang.org");
const tags = (path: string) => metaTags({ title: "Copies · Value semantics · Lugha", description: "A course.", path, site: SITE });
const value = (path: string, key: string) => tags(path).find((t) => t.key === key)?.content;

describe("metaTags", () => {
  it("gives the description, Open Graph and card tags", () => {
    expect(tags("/learn/05-value-semantics/01-copies/1/")).toEqual([
      { attr: "name", key: "description", content: "A course." },
      { attr: "property", key: "og:type", content: "website" },
      { attr: "property", key: "og:site_name", content: "Lugha" },
      { attr: "property", key: "og:title", content: "Copies · Value semantics · Lugha" },
      { attr: "property", key: "og:description", content: "A course." },
      { attr: "property", key: "og:url", content: "https://lugha-lang.org/learn/05-value-semantics/01-copies/1/" },
      { attr: "property", key: "og:image", content: "https://lugha-lang.org/og.png" },
      { attr: "property", key: "og:image:width", content: "1200" },
      { attr: "property", key: "og:image:height", content: "630" },
      { attr: "property", key: "og:image:alt", content: "The Lugha baobab on a sunset disc, with the words For code you can trust." },
      { attr: "name", key: "twitter:card", content: "summary_large_image" },
    ]);
  });

  it("keeps the page's own path, trailing slash or not", () => {
    expect(value("/", "og:url")).toBe("https://lugha-lang.org/");
    expect(value("/playground", "og:url")).toBe("https://lugha-lang.org/playground");
  });

  it("refuses a page without a description", () => {
    expect(() => metaTags({ title: "Lugha", description: "  ", path: "/", site: SITE })).toThrow(/description/);
  });

  it("refuses a build without the site's address", () => {
    expect(() => metaTags({ title: "Lugha", description: "A course.", path: "/", site: undefined })).toThrow(/site/);
  });
});

describe("og.png", () => {
  it("is a 1200×630 PNG", () => {
    const png = readFileSync(new URL("../public/og.png", import.meta.url));
    expect(png.subarray(1, 4).toString("ascii")).toBe("PNG");
    // A PNG's width and height are the first two big-endian 32-bit fields of its IHDR chunk.
    expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1200, 630]);
  });
});

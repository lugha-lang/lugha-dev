// Gives the tags in every page's head that link previews and search results read.
import { copy } from "./copy";

/** One `<meta>` tag: `attr` is `name` or `property`, as each tag's standard expects. */
export interface MetaTag {
  attr: "name" | "property";
  key: string;
  content: string;
}

// The size `public/og.png` is rendered at; previews use it to lay out the card before loading it.
const IMAGE_WIDTH = 1200;
const IMAGE_HEIGHT = 630;

/**
 * Gives a page's description, Open Graph and card tags, with absolute URLs built from `site`.
 *
 * Throws when `description` is blank or `site` is missing, so the build fails rather than ship a
 * page whose preview has no text or no image.
 */
export function metaTags(page: { title: string; description: string; path: string; site: URL | undefined }): MetaTag[] {
  const { title, description, path, site } = page;
  if (!description.trim()) throw new Error(`${path} has no description`);
  if (!site) throw new Error("the site's address is not set");
  const property = (key: string, content: string): MetaTag => ({ attr: "property", key, content });
  return [
    { attr: "name", key: "description", content: description },
    property("og:type", "website"),
    property("og:site_name", copy.meta.siteName),
    property("og:title", title),
    property("og:description", description),
    property("og:url", new URL(path, site).href),
    property("og:image", new URL("/og.png", site).href),
    property("og:image:width", String(IMAGE_WIDTH)),
    property("og:image:height", String(IMAGE_HEIGHT)),
    property("og:image:alt", copy.meta.imageAlt),
    { attr: "name", key: "twitter:card", content: "summary_large_image" },
  ];
}

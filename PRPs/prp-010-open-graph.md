## FEATURE: Open Graph and description metadata on every page, so a shared link shows a title, a description and one shared image.

## OBJECTIVE
When someone shares a lugha-lang.org link (chat apps, social sites, search results), the preview shows
the page's title, a one-sentence description and the Lugha image: the baobab mark, the "lugha"
wordmark and "For code you can trust." on the dark background. Nothing on the pages themselves
changes; only `<head>` does.

## CONTEXT
- Read first: `services/ui-web/src/layouts/Site.astro` (the only `<head>`), `astro.config.mjs`,
  `src/lib/copy.ts`, the six pages (`index`, `learn/[...id]`, `examples/index`, `examples/[slug]`,
  `playground`, `download`), `public/icon.svg`, `docs/DESIGN.md`, `docs/CODE_STYLE.md`,
  `test/e2e/a11y.spec.ts`.
- Creates: `services/ui-web/og/og.svg` (the image's source), `scripts/og.sh` or a small Playwright
  script that renders it to `public/og.png` (1200×630, committed), `test/meta.test.ts`, an e2e check.
- Changes: `astro.config.mjs` (`site`), `Site.astro` (a required `description` prop and the tags),
  `copy.ts` (the descriptions and the image's alt text), the six pages (each passes its description),
  CHANGELOG.md.
- Sources: the domain is lugha-lang.org, recorded in DECISIONS.md core decision 9 (API-8, owner
  2026-11-12) and confirmed by the owner for this PRP (https, no www). The headline is core decision 8.
  The mark and colours are core decision 3 and `public/icon.svg`. Open Graph protocol (ogp.me) and
  X's `summary_large_image` card.
- Decisions: none open apply. O7 (the rest of the home page) is about sections on the page, not `<head>`.

## REQUIREMENTS

### Must Do
- `site: "https://lugha-lang.org"` in `astro.config.mjs`; every absolute URL is built from it and
  `Astro.url.pathname`, never written by hand in a view.
- `Site.astro` takes a required `description` and emits, on every page:
  `<meta name="description">`, `og:type` (`website`), `og:site_name` ("Lugha"), `og:title` (the
  page's `<title>`), `og:description`, `og:url`, `og:image` (`https://lugha-lang.org/og.png`),
  `og:image:width` (1200), `og:image:height` (630), `og:image:alt`, `twitter:card`
  (`summary_large_image`).
- Descriptions: example pages use the example's `intro` from `content/examples/*/example.toml`;
  every other page uses its section's sentence from `copy.ts` (CONTENT below). All Learn steps share
  one sentence.
- A missing description fails `npm run check` / `npm run build` (the prop is required).
- `public/og.png` is rendered from `og/og.svg` by a script using the Playwright already in
  devDependencies, and committed. The image uses the token values from `docs/DESIGN.md`, the mark
  from `icon.svg`, Bricolage Grotesque for the wordmark, and the headline as its only text.
- The owner sees the PNG before the rest is built on it.

### Must NOT Do
- No change to anything visible on a page, to `services/api/`, the sandbox, `content/`,
  `services/ui-rk/`, `../lugha` or the Docker images.
- No per-page or generated images, no per-lesson descriptions (later, if wanted).
- No new dependency.
- No copy beyond CONTENT below.

## DESIGN
- Titles go in unshortened; each platform cuts long ones off its own way.
- `og:url` uses `new URL(Astro.url.pathname, Astro.site)`, so trailing slashes match the real page.
- Astro escapes attribute values, so an `intro` with quotes is safe.
- Security: no submitted code, no external input, no secrets, no new dependency.

## CONTENT
Approved by the owner, 2026-11-29, word for word:

| Page | Description |
|---|---|
| Home | Lugha is a programming language for code you can trust. This site teaches it and lets you run Lugha programs without installing anything. |
| Learn (every step) | A course in Lugha, split into short steps you can edit and run as you read. |
| Examples index | Real Lugha programs, explained piece by piece, that you can run or open in the Playground. |
| Example pages | The example's `intro`, unchanged. |
| Playground | Write Lugha code and run it without installing the compiler. |
| Download | Download lughac, the Lugha compiler, for your system, with checksums and install commands. |

- `og:site_name`: Lugha
- `og:image:alt`: The Lugha baobab on a sunset disc, with the words For code you can trust.
- On the image: "lugha" and "For code you can trust."

## TESTS
- [ ] Unit: the built HTML of each page type (Home, a Learn step, Examples index, an example,
      Playground, Download) has every tag in Must Do, with the expected description and absolute URLs.
- [ ] Unit: an example page's description equals its `intro`.
- [ ] Unit: `public/og.png` exists and is 1200×630.
- [ ] Type check: a page without `description` fails `npm run check`.
- [ ] e2e: on the deployed-shape stack, each page's `og:image` and `og:url` are absolute
      `https://lugha-lang.org/…` URLs and `/og.png` is served.

## ACCEPTANCE
- [ ] Every page has the tags, with the approved copy.
- [ ] `npm test`, `npm run check`, `npm run build` and `npm run e2e` pass in `services/ui-web`
      (the API and lessons are untouched, so the content and hostile suites aren't needed).
- [ ] For the owner, by eye: `public/og.png`; after deploying, a lugha-lang.org link pasted into a
      chat app or a preview checker (e.g. opengraph.xyz) shows the title, description and image.

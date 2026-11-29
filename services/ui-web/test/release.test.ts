// Checks reading content/download/release.toml and what the Download page shows from it.
import { describe, expect, it } from "vitest";
import {
  caveatFor,
  formatDate,
  formatSize,
  installFor,
  needsFor,
  parseRelease,
  verifyCommand,
  viewsOf,
  type Release,
} from "../src/content/release";

const SHA = "0f2dfe50adb594c58a7d874108119a703cfe0dd3789a2df006ad7f4215ddc298";

const ARCHIVES: [string, string][] = [
  ["linux-x86_64", "x86_64-unknown-linux-gnu.tar.gz"],
  ["linux-aarch64", "aarch64-unknown-linux-gnu.tar.gz"],
  ["macos-aarch64", "aarch64-apple-darwin.tar.gz"],
  ["windows-x86_64", "x86_64-pc-windows-msvc.zip"],
  ["windows-aarch64", "aarch64-pc-windows-msvc.zip"],
];

const archive = (system: string, file: string, size = "29774943", sha = SHA) =>
  `[[archive]]\nsystem = "${system}"\nfile = "${file}"\nsize = ${size}\nsha256 = "${sha}"\n`;

const toml = (archives = ARCHIVES.map(([s, t]) => archive(s, `lughac-0.18.24-${t}`)).join("\n"), head = 'version = "0.18.24"\ndate = "2026-11-29"') =>
  `${head}\n\n${archives}`;

function good(): Release {
  const r = parseRelease(toml());
  if (!r.ok) throw new Error(r.error.join("\n"));
  return r.value;
}

describe("parseRelease", () => {
  it("reads a release, its archives in the page's order", () => {
    const shuffled = [...ARCHIVES].reverse().map(([s, t]) => archive(s, `lughac-0.18.24-${t}`)).join("\n");
    const r = parseRelease(toml(shuffled));
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.value.version).toBe("0.18.24");
    expect(r.value.date).toBe("2026-11-29");
    expect(r.value.archives.map((a) => a.system)).toEqual(ARCHIVES.map(([s]) => s));
    expect(r.value.archives[0]).toEqual({ system: "linux-x86_64", file: "lughac-0.18.24-x86_64-unknown-linux-gnu.tar.gz", size: 29774943, sha256: SHA });
  });

  it("refuses text that isn't TOML", () => {
    const r = parseRelease("version = ");
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error[0]).toMatch(/^release\.toml: not TOML/);
  });

  it("refuses a missing version and a date that isn't a day", () => {
    const r = parseRelease(toml(undefined, 'date = "29 November"'));
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.error).toContain("release.toml: version must be a version number, like 0.18.24");
      expect(r.error).toContain("release.toml: date must be a day, like 2026-11-29");
    }
  });

  it("refuses a release with no archives", () => {
    const r = parseRelease('version = "0.18.24"\ndate = "2026-11-29"\n');
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toContain("release.toml: no [[archive]] entries");
  });

  it("lists every problem with the archives at once", () => {
    const bad = [
      archive("linux-x86_64", "lughac-0.18.23-x86_64-unknown-linux-gnu.tar.gz"),
      archive("linux-aarch64", "lughac-0.18.24-aarch64-unknown-linux-gnu.tar.gz", "0"),
      archive("macos-aarch64", "lughac-0.18.24-aarch64-apple-darwin.tar.gz", "12.5", "ABC"),
      archive("macos-aarch64", "lughac-0.18.24-aarch64-apple-darwin.tar.gz"),
      archive("freebsd", "lughac-0.18.24-x86_64-unknown-freebsd.tar.gz"),
    ].join("\n");
    const r = parseRelease(toml(bad));
    expect(r.ok).toBe(false);
    if (!r.ok)
      expect(r.error).toEqual([
        'archive 1: file must be "lughac-0.18.24-x86_64-unknown-linux-gnu.tar.gz"',
        "archive 2: size must be a whole number of bytes above 0",
        "archive 3: size must be a whole number of bytes above 0",
        "archive 3: sha256 must be 64 lowercase hex digits",
        "archive 4: macos-aarch64 is listed twice",
        'archive 5: unknown system "freebsd"',
        "release.toml: no archive for windows-x86_64",
        "release.toml: no archive for windows-aarch64",
      ]);
  });
});

describe("formatSize", () => {
  it("gives megabytes to one decimal", () => {
    expect(formatSize(29774943)).toBe("29.8 MB");
    expect(formatSize(143969075)).toBe("144.0 MB");
  });
});

describe("formatDate", () => {
  it("writes a day out in words", () => {
    expect(formatDate("2026-11-29")).toBe("29 November 2026");
    expect(formatDate("2027-01-05")).toBe("5 January 2027");
  });
});

describe("installFor", () => {
  it("gives Linux one box: check, unpack, PATH, version", () => {
    expect(installFor(good(), "linux-aarch64")).toEqual([
      {
        kind: "command",
        text: [
          "sha256sum --ignore-missing -c SHA256SUMS",
          "tar xzf lughac-0.18.24-aarch64-unknown-linux-gnu.tar.gz",
          'export PATH="$PWD/lughac-0.18.24-aarch64-unknown-linux-gnu:$PATH"',
          "lughac --version",
        ].join("\n"),
      },
    ]);
  });

  it("checks with shasum on a Mac", () => {
    const [box] = installFor(good(), "macos-aarch64");
    expect(box).toMatchObject({ kind: "command" });
    if (box.kind === "command") expect(box.text.split("\n")[0]).toBe("shasum -a 256 --ignore-missing -c SHA256SUMS");
  });

  it("gives Windows a sentence and the unblock command", () => {
    const blocks = installFor(good(), "windows-aarch64");
    expect(blocks.map((b) => b.kind)).toEqual(["text", "command"]);
    expect(blocks[1]).toEqual({ kind: "command", text: "Get-ChildItem -Recurse | Unblock-File" });
  });
});

describe("needsFor and caveatFor", () => {
  it("gives Linux what it needs and no caveat", () => {
    expect(needsFor("linux-x86_64").map((b) => b.kind)).toEqual(["text"]);
    expect(caveatFor(good(), "linux-x86_64")).toEqual([]);
  });

  it("gives a Mac openssl and the quarantine command for this version", () => {
    expect(needsFor("macos-aarch64")[1]).toEqual({ kind: "command", text: "brew install openssl@3" });
    expect(caveatFor(good(), "macos-aarch64")[1]).toEqual({
      kind: "command",
      text: "xattr -dr com.apple.quarantine lughac-0.18.24-aarch64-apple-darwin",
    });
  });

  it("gives Windows nothing it needs, and Smart App Control", () => {
    expect(needsFor("windows-x86_64")).toEqual([]);
    expect(caveatFor(good(), "windows-x86_64").map((b) => b.kind)).toEqual(["text"]);
  });
});

describe("verifyCommand", () => {
  it("names the file", () => {
    expect(verifyCommand(good().archives[3])).toBe("gh attestation verify lughac-0.18.24-x86_64-pc-windows-msvc.zip -R lugha-lang/lugha");
  });
});

describe("viewsOf", () => {
  it("gives each system everything the page shows for it, in order", () => {
    const views = viewsOf(good());
    expect(views.map((v) => v.id)).toEqual(ARCHIVES.map(([s]) => s));
    expect(views[2]).toMatchObject({
      id: "macos-aarch64",
      name: "Mac",
      runsOn: "Apple Silicon, macOS 14.4+",
      file: "lughac-0.18.24-aarch64-apple-darwin.tar.gz",
      href: "https://github.com/lugha-lang/lugha/releases/download/v0.18.24/lughac-0.18.24-aarch64-apple-darwin.tar.gz",
      size: "29.8 MB",
      sha256: SHA,
      verify: "gh attestation verify lughac-0.18.24-aarch64-apple-darwin.tar.gz -R lugha-lang/lugha",
    });
    expect(views[2].needs).toEqual(needsFor("macos-aarch64"));
    expect(views[2].caveat).toEqual(caveatFor(good(), "macos-aarch64"));
  });
});

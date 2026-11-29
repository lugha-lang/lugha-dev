// Reads content/download/release.toml, the lughac release the Download page offers, and gives the
// commands and notes the page shows for each system. Which words the page uses is `lib/copy`'s.
import { parse as parseToml } from "smol-toml";
import { copy } from "../lib/copy";
import { err, ok, type Result } from "../lib/result";

/** Names one of the systems lughac is released for. */
export type SystemId = "linux-x86_64" | "linux-aarch64" | "macos-aarch64" | "windows-x86_64" | "windows-aarch64";

/** Lists every system, in the order the page shows them. */
export const SYSTEMS: readonly SystemId[] = ["linux-x86_64", "linux-aarch64", "macos-aarch64", "windows-x86_64", "windows-aarch64"];

// The target each archive is built for, and so its file name: lughac-<version>-<target><ext>.
const TARGETS: Record<SystemId, { target: string; ext: string }> = {
  "linux-x86_64": { target: "x86_64-unknown-linux-gnu", ext: ".tar.gz" },
  "linux-aarch64": { target: "aarch64-unknown-linux-gnu", ext: ".tar.gz" },
  "macos-aarch64": { target: "aarch64-apple-darwin", ext: ".tar.gz" },
  "windows-x86_64": { target: "x86_64-pc-windows-msvc", ext: ".zip" },
  "windows-aarch64": { target: "aarch64-pc-windows-msvc", ext: ".zip" },
};

/** Links to lughac's releases on GitHub. */
export const RELEASES = "https://github.com/lugha-lang/lugha/releases";

/** Holds one archive of a release. */
export interface Archive {
  system: SystemId;
  file: string;
  /** In bytes. */
  size: number;
  /** Lowercase hex. */
  sha256: string;
}

/** Holds a release: its version (`0.18.24`), its day (`2026-11-29`) and an archive per system, in `SYSTEMS` order. */
export interface Release {
  version: string;
  date: string;
  archives: Archive[];
}

/** Holds one piece of what the page shows for a system: a sentence, or a command to copy. */
export type Block = { kind: "text"; parts: readonly string[] } | { kind: "command"; text: string };

const isSystem = (s: unknown): s is SystemId => typeof s === "string" && (SYSTEMS as readonly string[]).includes(s);

/** Gives an archive's file name for a version. */
export function fileName(version: string, system: SystemId): string {
  const t = TARGETS[system];
  return `lughac-${version}-${t.target}${t.ext}`;
}

/**
 * Reads release.toml.
 *
 * Errors: every problem found, each a sentence starting with where it is ("release.toml: …" or
 * "archive 2: …"): text that isn't TOML, a version or day in the wrong form, no archives, an unknown
 * or repeated system, a file name that isn't the one the version and system give, a size that isn't a
 * whole number of bytes above 0, a SHA256 that isn't 64 lowercase hex digits, and a missing system.
 */
export function parseRelease(text: string): Result<Release, string[]> {
  let doc: Record<string, unknown>;
  try {
    doc = parseToml(text);
  } catch (e) {
    return err([`release.toml: not TOML: ${(e as Error).message.split("\n")[0]}`]);
  }
  const problems: string[] = [];
  const version = doc.version;
  const versionOk = typeof version === "string" && /^\d+\.\d+\.\d+$/.test(version);
  if (!versionOk) problems.push("release.toml: version must be a version number, like 0.18.24");
  const date = doc.date;
  if (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(date))) {
    problems.push("release.toml: date must be a day, like 2026-11-29");
  }
  const entries = doc.archive;
  if (!Array.isArray(entries) || entries.length === 0) {
    problems.push("release.toml: no [[archive]] entries");
    return err(problems);
  }
  const seen = new Map<SystemId, Archive>();
  entries.forEach((a: Record<string, unknown>, i) => {
    const at = `archive ${i + 1}`;
    if (!isSystem(a.system)) {
      problems.push(`${at}: unknown system "${String(a.system)}"`);
      return;
    }
    const system = a.system;
    if (seen.has(system)) {
      problems.push(`${at}: ${system} is listed twice`);
      return;
    }
    if (versionOk && a.file !== fileName(version as string, system)) {
      problems.push(`${at}: file must be "${fileName(version as string, system)}"`);
    }
    if (typeof a.size !== "number" || !Number.isInteger(a.size) || a.size <= 0) {
      problems.push(`${at}: size must be a whole number of bytes above 0`);
    }
    if (typeof a.sha256 !== "string" || !/^[0-9a-f]{64}$/.test(a.sha256)) {
      problems.push(`${at}: sha256 must be 64 lowercase hex digits`);
    }
    seen.set(system, { system, file: String(a.file), size: Number(a.size), sha256: String(a.sha256) });
  });
  for (const s of SYSTEMS) if (!seen.has(s)) problems.push(`release.toml: no archive for ${s}`);
  if (problems.length > 0) return err(problems);
  return ok({ version: version as string, date: date as string, archives: SYSTEMS.map((s) => seen.get(s) as Archive) });
}

/** Gives a size in bytes as megabytes to one decimal: `29.8 MB`. */
export function formatSize(bytes: number): string {
  return `${(bytes / 1_000_000).toFixed(1)} MB`;
}

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

/** Writes a day (`2026-11-29`) out in words: `29 November 2026`. */
export function formatDate(day: string): string {
  const [y, m, d] = day.split("-").map(Number);
  return `${d} ${MONTHS[m - 1]} ${y}`;
}

/** Gives the address an archive is downloaded from. */
export function downloadUrl(release: Release, archive: Archive): string {
  return `${RELEASES}/download/v${release.version}/${archive.file}`;
}

/** Gives the address of the release's page, where its notes are. */
export function releaseUrl(release: Release): string {
  return `${RELEASES}/tag/v${release.version}`;
}

/** Gives the address of the release's SHA256SUMS. */
export function sumsUrl(release: Release): string {
  return `${RELEASES}/download/v${release.version}/SHA256SUMS`;
}

/** Gives what Install shows for a system. */
export function installFor(release: Release, system: SystemId): Block[] {
  if (system.startsWith("windows")) {
    return [
      { kind: "text", parts: copy.downloadPage.unzip },
      { kind: "command", text: "Get-ChildItem -Recurse | Unblock-File" },
    ];
  }
  const folder = `lughac-${release.version}-${TARGETS[system].target}`;
  const check = system === "macos-aarch64" ? "shasum -a 256 --ignore-missing -c SHA256SUMS" : "sha256sum --ignore-missing -c SHA256SUMS";
  return [{ kind: "command", text: [check, `tar xzf ${folder}.tar.gz`, `export PATH="$PWD/${folder}:$PATH"`, "lughac --version"].join("\n") }];
}

/** Gives what else a system needs before lughac can build programs; nothing on Windows, whose download carries it. */
export function needsFor(system: SystemId): Block[] {
  if (system === "macos-aarch64") {
    return [
      { kind: "text", parts: copy.downloadPage.macNeeds },
      { kind: "command", text: "brew install openssl@3" },
    ];
  }
  if (system.startsWith("linux")) return [{ kind: "text", parts: copy.downloadPage.linuxNeeds }];
  return [];
}

/** Gives what a system does with an unsigned download; nothing on Linux. */
export function caveatFor(release: Release, system: SystemId): Block[] {
  if (system === "macos-aarch64") {
    return [
      { kind: "text", parts: copy.downloadPage.macUnsigned },
      { kind: "command", text: `xattr -dr com.apple.quarantine lughac-${release.version}-${TARGETS[system].target}` },
    ];
  }
  if (system.startsWith("windows")) return [{ kind: "text", parts: copy.downloadPage.windowsUnsigned }];
  return [];
}

/** Gives the command that checks an archive was built by lughac's release workflow. */
export function verifyCommand(archive: Archive): string {
  return `gh attestation verify ${archive.file} -R lugha-lang/lugha`;
}

/** Holds everything the Download page shows for one system. */
export interface View {
  id: SystemId;
  name: string;
  runsOn: string;
  file: string;
  href: string;
  /** Already written out: `29.8 MB`. */
  size: string;
  sha256: string;
  install: Block[];
  needs: Block[];
  caveat: Block[];
  verify: string;
}

/** Gives what the page shows for each system, in `SYSTEMS` order. */
export function viewsOf(release: Release): View[] {
  return release.archives.map((a) => ({
    id: a.system,
    name: copy.downloadPage.systems[a.system],
    runsOn: copy.downloadPage.runsOn[a.system],
    file: a.file,
    href: downloadUrl(release, a),
    size: formatSize(a.size),
    sha256: a.sha256,
    install: installFor(release, a.system),
    needs: needsFor(a.system),
    caveat: caveatFor(release, a.system),
    verify: verifyCommand(a),
  }));
}

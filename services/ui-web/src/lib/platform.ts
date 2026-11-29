// Guesses which lughac download suits the visitor's computer from what the browser reports. Doesn't
// read the browser itself: the Download page passes in what it has.
import type { SystemId } from "../content/release";

/** Holds what the browser says about its system. */
export interface Reported {
  /** `navigator.userAgentData.platform`, where the browser has it: "Windows", "macOS", "Linux". */
  uaPlatform?: string;
  /** `navigator.platform`: "Win32", "MacIntel", "Linux x86_64". */
  platform: string;
  userAgent: string;
}

/**
 * Gives the system to show first. Every Mac gets the Apple Silicon download, the only one there is:
 * Safari and Chrome report "MacIntel" on both kinds of Mac. Phones and anything unrecognised get
 * Linux x86-64, the page's default.
 */
export function guessSystem(r: Reported): SystemId {
  const all = `${r.uaPlatform ?? ""} ${r.platform} ${r.userAgent}`;
  if (/android|iphone|ipad|ipod/i.test(all)) return "linux-x86_64";
  const os = (r.uaPlatform ?? "").toLowerCase();
  const arm = /\b(arm64|aarch64)\b/i.test(all);
  if (os === "windows" || (!os && /\bwin/i.test(`${r.platform} ${r.userAgent}`))) return arm ? "windows-aarch64" : "windows-x86_64";
  if (os === "macos" || (!os && /\bmac/i.test(`${r.platform} ${r.userAgent}`))) return "macos-aarch64";
  if (os === "linux" || (!os && /linux/i.test(`${r.platform} ${r.userAgent}`))) return arm ? "linux-aarch64" : "linux-x86_64";
  return "linux-x86_64";
}

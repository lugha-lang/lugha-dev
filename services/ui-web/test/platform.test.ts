// Checks guessing a visitor's system from what the browser reports.
import { describe, expect, it } from "vitest";
import { guessSystem } from "../src/lib/platform";

const WIN = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36";
const MAC = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15";
const LINUX = "Mozilla/5.0 (X11; Linux x86_64; rv:133.0) Gecko/20100101 Firefox/133.0";
const LINUX_ARM = "Mozilla/5.0 (X11; Linux aarch64; rv:133.0) Gecko/20100101 Firefox/133.0";
const ANDROID = "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36";
const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1";

describe("guessSystem", () => {
  it("finds Windows, Arm only when the browser says so", () => {
    expect(guessSystem({ platform: "Win32", userAgent: WIN })).toBe("windows-x86_64");
    expect(guessSystem({ platform: "Win32", userAgent: WIN.replace("x64", "ARM64") })).toBe("windows-aarch64");
  });

  it("gives every Mac the Apple Silicon download, the only one there is", () => {
    expect(guessSystem({ platform: "MacIntel", userAgent: MAC })).toBe("macos-aarch64");
    expect(guessSystem({ uaPlatform: "macOS", platform: "", userAgent: "" })).toBe("macos-aarch64");
  });

  it("finds Linux and Linux on Arm", () => {
    expect(guessSystem({ platform: "Linux x86_64", userAgent: LINUX })).toBe("linux-x86_64");
    expect(guessSystem({ platform: "Linux aarch64", userAgent: LINUX_ARM })).toBe("linux-aarch64");
  });

  it("prefers the client hint's platform", () => {
    expect(guessSystem({ uaPlatform: "Windows", platform: "Linux x86_64", userAgent: LINUX })).toBe("windows-x86_64");
  });

  it("keeps Linux x86-64 for phones and anything unknown", () => {
    expect(guessSystem({ uaPlatform: "Android", platform: "Linux armv8l", userAgent: ANDROID })).toBe("linux-x86_64");
    expect(guessSystem({ platform: "iPhone", userAgent: IPHONE })).toBe("linux-x86_64");
    expect(guessSystem({ platform: "", userAgent: "" })).toBe("linux-x86_64");
  });
});

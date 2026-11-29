// Holds every sentence the interface shows, each one approved as written. Nothing a visitor reads
// is written anywhere else; lesson and example text comes from content/.

/** Gives every sentence the interface shows. */
export const copy = {
  headline: "For code you can trust.",
  nav: { learn: "Learn", examples: "Examples", playground: "Playground", download: "Download", github: "GitHub", home: "Lugha home", menu: "Menu" },
  home: { start: "Start learning", examples: "Examples", playground: "Playground", card: "fib.la" },
  // What link previews and search results show for each page; example pages use their own intro.
  meta: {
    siteName: "Lugha",
    imageAlt: "The Lugha baobab on a sunset disc, with the words For code you can trust.",
    home: "Lugha is a programming language for code you can trust. This site teaches it and lets you run Lugha programs without installing anything.",
    learn: "A course in Lugha, split into short steps you can edit and run as you read.",
    playground: "Write Lugha code and run it without installing the compiler.",
    download: "Download lughac, the Lugha compiler, for your system, with checksums and install commands.",
  },
  footer: (version: string) => [version, "Lugha v18", "Free software, GPL-3.0"],

  run: "Run",
  running: "Running…",
  reset: "Reset",
  solve: "Solve",
  previous: "Previous",
  next: "Next",
  stepOf: (n: number, m: number) => `Step ${n} of ${m}`,
  outline: "Course outline",
  startOver: "Start over",
  startOverAsk: "Start the course over? Your progress will be cleared.",
  files: "Files",
  output: "Output",
  tests: "Tests",
  input: "Input",
  arguments: "Arguments",
  // The help lines alternate plain text and code: every second part is shown as code.
  argumentsHelp: ["Passed after ", "--", "; ", "main", " takes them as ", "args: string[]", "."],
  stdin: "Standard input",
  stdinHelp: ["What ", "console.read_line()", " reads, one line at a time."],
  format: "Format",
  test: "Test",
  share: "Share",
  download: "Download",
  newProject: "New",
  newProjectAsk: "Start a new project? The current one will be replaced.",
  copyCode: "Copy code",
  copied: "Copied",
  openInPlayground: "Open in Playground",
  openInPlaygroundAsk: "Replace your Playground project with this code?",
  filterExamples: "Filter examples",
  pressRun: "Press Run.",
  exited: (code: number) => `Exited with code ${code}`,
  moreAbout: (code: string) => `More about ${code}`,
  openedFromLink: "Opened from a link",
  linkCopied: "Link copied.",
  tooBigToShare: "This project is too big to share as a link; use Download instead.",
  editOnGitHub: "Edit this lesson on GitHub",
  seeAlso: (title: string) => `See it in a real program: ${title}`,

  // The Download page. Text given as parts alternates plain text and code, like the help lines above.
  downloadPage: {
    title: "Download · Lugha",
    heading: "Download lughac",
    releaseNotes: "Release notes",
    systemGroup: "System",
    systems: {
      "linux-x86_64": "Linux x86-64",
      "linux-aarch64": "Linux ARM64",
      "macos-aarch64": "Mac",
      "windows-x86_64": "Windows x64",
      "windows-aarch64": "Windows ARM64",
    },
    runsOn: {
      "linux-x86_64": "glibc 2.35+",
      "linux-aarch64": "glibc 2.35+",
      "macos-aarch64": "Apple Silicon, macOS 14.4+",
      "windows-x86_64": "Windows 10+",
      "windows-aarch64": "Windows 11",
    },
    downloadFor: (system: string) => `Download for ${system}`,
    sha256: "SHA256",
    copy: "Copy",
    copyThis: (command: string) => `Copy ${command}`,
    install: "Install",
    unzip: ["Unzip it and add the folder to ", "PATH", "."],
    needed: "Also needed",
    linuxNeeds: ["", "build-essential", ", and ", "libssl-dev", " for ", "std.tls", " and ", "std.crypto", "."],
    macNeeds: ["Xcode's command-line tools, and for TLS:"],
    unsigned: "Not signed yet",
    macUnsigned: ["If macOS won't open it:"],
    windowsUnsigned: ["If Smart App Control is on, lughac won't run at all."],
    all: "All downloads",
    columns: { system: "System", file: "File", size: "Size", sha256: "SHA256" },
    verify: "Verify",
  },

  // The output panel: the API's sentences and the site's own.
  stoppedTime: "Your program was stopped after 5 seconds.",
  stoppedMemory: "Your program was stopped because it used more than 256 MB of memory.",
  outputCut: "Its output was cut off at 64 KB.",
  busy: "The server is busy. Try again in a moment.",
  offline: "You're offline. Your code is saved here; run it when you're back.",
  service: "Couldn't run your code right now. Try again in a moment.",
} as const;

/** Links to Lugha's repository on GitHub. */
export const GITHUB = "https://github.com/lugha-lang/lugha";
/** Links to content/ on GitHub, for "Edit this lesson on GitHub". */
export const CONTENT_ON_GITHUB = "https://github.com/lugha-lang/lugha-dev/tree/main/content";

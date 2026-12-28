/// <reference types="node" />
// What `index.html` does before the app: its own script, read from the disk and run here.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { applyPersistedTheme } from "@eifi1/ui-kit";
import { afterEach, describe, expect, it, vi } from "vitest";
import { STORAGE } from "@/shared/lib/storage-keys";
import { exhibitPages, shellPage } from "../../link-pages";
import { catalogue } from "../../whole-catalogue";

// Through a function: Vite takes `new URL("…", import.meta.url)` for an asset of the site.
const at = (relative: string) => fileURLToPath(new URL(relative, import.meta.url));
const INDEX = readFileSync(at("../../index.html"), "utf8");
const SCRIPT = /<script>([\s\S]*?)<\/script>/.exec(INDEX)![1];
const root = document.documentElement;

/** What the reader's browser says and holds, then `start`, then what the page became. */
function themed(system: "light" | "dark", stored: string | null, start: () => void) {
  root.className = "";
  root.style.colorScheme = "";
  localStorage.clear();
  if (stored !== null) localStorage.setItem(STORAGE.theme, stored);
  vi.stubGlobal("matchMedia", () => ({ matches: system === "dark" }));
  start();
  return { dark: root.classList.contains("dark"), scheme: root.style.colorScheme };
}
const early = () => void new Function(SCRIPT)();

afterEach(() => {
  vi.unstubAllGlobals();
  localStorage.clear();
  root.className = "";
  root.style.colorScheme = "";
});

describe("the page before the app has started", () => {
  const kept = (state: unknown) => JSON.stringify({ state, version: 2 });
  const STORED = [
    null,
    "not json",
    "null",
    "{}",
    kept({ preference: "dark" }),
    kept({ preference: "light" }),
    kept({ preference: "system" }),
    kept({ preference: "blue" }),
    kept({ mode: "dark" }),
    kept({ preference: "blue", mode: "light" }),
  ];

  it.each(STORED)("has the theme the kit gives it, for %s", (stored) => {
    for (const system of ["light", "dark"] as const) {
      const kit = themed(system, stored, () => void applyPersistedTheme(STORAGE.theme));
      expect(themed(system, stored, early), system).toEqual(kit);
    }
  });

  it("is dark from the start for a reader who chose dark on a light system", () => {
    expect(themed("light", kept({ preference: "dark" }), early)).toEqual({ dark: true, scheme: "dark" });
  });

  it("hides the words it is sent with only where a script runs, and not for good", () => {
    const de = catalogue("de-CH");
    const [page] = exhibitPages([{ exhibit: "flock", path: "/flock" }], de, "/exhibits");
    const { html } = shellPage(INDEX, page);
    expect(html).toContain('<div id="root"><main data-sent ');
    // The class comes from the script alone: without one the words stand.
    expect(html).toContain('<html lang="de-CH">');
    expect(html).toMatch(/\.starting #root > main\[data-sent\] \{\s*visibility: hidden;\s*animation: sent-words/);
    themed("light", null, early);
    expect(root).toHaveClass("starting");
    // Before the app's own script and the root, so before anything is painted.
    expect(html.indexOf(SCRIPT)).toBeLessThan(html.indexOf('<div id="root">'));
  });
});

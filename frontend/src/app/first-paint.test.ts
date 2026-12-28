/// <reference types="node" />
// What `index.html` does before the app: its own script, read from the disk and run here.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { applyPersistedTheme } from "@eifi1/ui-kit";
import { render } from "@testing-library/react";
import { createElement } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { STORAGE } from "@/shared/lib/storage-keys";
import { useEndsSkeleton, useHoldsSkeleton } from "./page-start";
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

  it("draws a skeleton in the sent page, folded as the reader left the sidebar", () => {
    expect(INDEX).toMatch(/<div id="skeleton" aria-hidden="true">/);
    themed("dark", null, early);
    expect(root).not.toHaveClass("folded");
    themed("dark", null, () => {
      localStorage.setItem(STORAGE.sidebar, "1");
      early();
    });
    expect(root).toHaveClass("folded");
  });
});

describe("the skeleton's end", () => {
  const Waits = () => {
    useHoldsSkeleton();
    return null;
  };
  const App = ({ waits }: { waits: boolean }) => {
    useEndsSkeleton();
    return waits ? createElement(Waits) : null;
  };

  it("comes at once with a page that needs no chunk", () => {
    root.classList.add("starting");
    render(createElement(App, { waits: false }));
    expect(root).not.toHaveClass("starting");
  });

  it("waits while a page's chunk is fetched, and comes with the page", () => {
    root.classList.add("starting");
    const { rerender } = render(createElement(App, { waits: true }));
    expect(root).toHaveClass("starting");
    rerender(createElement(App, { waits: false }));
    expect(root).not.toHaveClass("starting");
  });
});

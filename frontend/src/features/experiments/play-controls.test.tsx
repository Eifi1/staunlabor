/// <reference types="node" />
/**
 * The play controls on a phone (Marcel, 2026-12-17, on /stirling's three lines of
 * buttons: "Das ist zu viel", then "Bei allen"): Run/Pause, Restart and an action
 * whose icon speaks show their glyph alone in the phone layout, their words staying
 * their name; from `md` up, and where there is no `matchMedia` (jsdom, so every
 * page's own test), the words stand on the button. And no page takes the kit's
 * Run/Pause or Restart past the wrapper, or its row would wrap again on a phone.
 */
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { Shuffle } from "lucide-react";
import { renderWithProviders } from "@/test/render";
import { IconAction, RestartButton, RunPauseButton } from "./play-controls";

/** A browser whose viewport is a phone's (below `md`) or wider. The kit asks
 *  `(width < 768px)` for the phone layout. */
function viewport(phone: boolean) {
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: query.startsWith("(width <") ? phone : false,
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  }));
}

afterEach(() => {
  vi.unstubAllGlobals();
});

/** A card's row: the kit's two, with a page's own words for Restart, and an action. */
function Row() {
  return (
    <>
      <RunPauseButton running={false} onRunningChange={() => {}} />
      <RestartButton onClick={() => {}} labels={{ restart: "Upright" }} />
      <IconAction icon={Shuffle} label="New droplets" variant="secondary" onClick={() => {}} />
    </>
  );
}
const NAMES = ["Run", "Upright", "New droplets"];

describe("the play controls", () => {
  it("show their glyph alone on a phone, their words their name", () => {
    viewport(true);
    renderWithProviders(<Row />);
    for (const name of NAMES) {
      const button = screen.getByRole("button", { name });
      expect(button).toHaveAttribute("aria-label", name);
      expect(button).not.toHaveTextContent(name);
      expect(button.querySelector("svg")).not.toBeNull();
    }
  });

  it("show their glyph and their words from md up", () => {
    viewport(false);
    renderWithProviders(<Row />);
    for (const name of NAMES) {
      const button = screen.getByRole("button", { name });
      expect(button).toHaveTextContent(name);
      expect(button).not.toHaveAttribute("aria-label");
      expect(button.querySelector("svg")).not.toBeNull();
    }
  });

  it("show their words where the browser answers no media query, as in a page's tests", () => {
    renderWithProviders(<Row />);
    for (const name of NAMES) expect(screen.getByRole("button", { name })).toHaveTextContent(name);
  });

  it("do on a phone what they do with their words: run, pause, act, and not when disabled", () => {
    viewport(true);
    const running = vi.fn();
    const shuffled = vi.fn();
    renderWithProviders(
      <>
        <RunPauseButton running onRunningChange={running} />
        <IconAction icon={Shuffle} label="New droplets" onClick={shuffled} />
        <IconAction icon={Shuffle} label="New dice" disabled onClick={shuffled} />
      </>,
    );
    act(() => fireEvent.click(screen.getByRole("button", { name: "Pause" })));
    act(() => fireEvent.click(screen.getByRole("button", { name: "New droplets" })));
    act(() => fireEvent.click(screen.getByRole("button", { name: "New dice" })));
    expect(running).toHaveBeenCalledWith(false);
    expect(shuffled).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("button", { name: "New dice" })).toBeDisabled();
  });
});

// Not `new URL("…", import.meta.url)`: Vite rewrites that into a served URL.
const SRC = join(dirname(fileURLToPath(import.meta.url)), "../..");

function sources(dir: string): { name: string; source: string }[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return sources(path);
    return /\.tsx?$/.test(entry.name) ? [{ name: relative(SRC, path), source: readFileSync(path, "utf8") }] : [];
  });
}

describe("every page's Run/Pause and Restart", () => {
  it("come through play-controls, which gives them their glyph alone on a phone", () => {
    const fromKit = /import \{[^}]*\b(RunPauseButton|RestartButton)\b[^}]*\} from "@eifi1\/ui-kit"/;
    const past = sources(SRC)
      .filter(({ name, source }) => !name.endsWith("play-controls.tsx") && fromKit.test(source))
      .map(({ name }) => name);
    expect(past).toEqual([]);
  });
});

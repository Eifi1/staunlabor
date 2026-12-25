/**
 * The page of the gong that blooms against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`):
 * the drawings, every equation explained; the hard stroke, the soft one, a thicker sheet; a stroke running on faked frames;
 * the check cases' "Set it up"; the preview.
 *
 * Read for a reader who asked for reduced motion, for whom a stroke's two seconds are over at once, but for the one test
 * that lets the sheet swing.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { GongPage, GongPreview } from "./gong-page";

const X = E.gong;
const S = X.play.status;
const filled = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent)
    .join(" ");
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
/** Types `value` into a slider's number. */
const typeIn = (name: string, value: string) => {
  const box = screen.getByRole("textbox", { name });
  act(() => fireEvent.change(box, { target: { value } }));
  act(() => fireEvent.blur(box));
};
const sheet = () => screen.findByRole("img", { name: X.view_sheet });
/** jsdom has no matchMedia; here it answers as the browser of a reader who did or did not ask for reduced motion. */
const motion = (reduced: boolean) =>
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: reduced && query === "(prefers-reduced-motion: reduce)",
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  }));

/** The frames are taken by hand: `pass` lets so many seconds go by, 50 ms a frame. */
let pass: (seconds: number) => void;

beforeEach(() => {
  mockExperiments();
  motion(true);
  let now = 0;
  let waiting: FrameRequestCallback[] = [];
  vi.stubGlobal("requestAnimationFrame", (call: FrameRequestCallback) => waiting.push(call));
  vi.stubGlobal("cancelAnimationFrame", () => {});
  pass = (seconds) => {
    for (let k = 0; k < seconds * 20; k += 1) {
      const calls = waiting;
      waiting = [];
      now += 50;
      act(() => calls.forEach((call) => call(now)));
    }
  };
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("the gong that blooms", () => {
  it("draws the sheet at rest and its charts, every equation explained, and waits for the stroke", async () => {
    renderWithProviders(<GongPage />);
    await sheet();
    for (const name of [X.view_shares, X.view_brightness, X.view_strokes]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // Four in the model, two in how it is computed, five check cases.
    expect(legends()).toHaveLength(11);
    expect(status()).toContain(S.wait);
  });

  it("blooms after the hard stroke and stays dull after the soft one", async () => {
    renderWithProviders(<GongPage />);
    await sheet();
    press(X.play.hard);
    expect(status()).toContain(filled(S.bloom, { first: "42", now: "190" }));
    press(X.play.soft);
    expect(status()).toContain(filled(S.plain, { first: "22", now: "22" }));
    expect(sliderText(X.play.force)).toMatch(/^10\b/);
  });

  it("is at rest again on another sheet, and a thicker one does not bloom under the same stroke", async () => {
    renderWithProviders(<GongPage />);
    await sheet();
    press(X.play.hard);
    typeIn(`${X.play.thickness} (mm)`, "1.5");
    expect(status()).toContain(S.wait);
    press(X.play.hard);
    expect(status()).toContain(filled(S.plain, { first: "36", now: "33" }));
  });

  it("swings ten times slowed and stops by itself after two seconds of the sheet's", async () => {
    motion(false);
    renderWithProviders(<GongPage />);
    await sheet();
    press(X.play.hard);
    pass(5);
    expect(status()).toContain(S.running);
    pass(16);
    expect(status()).toContain(filled(S.bloom, { first: "42", now: "190" }));
  }, 60_000);

  it("sets up the checks' softest stroke", async () => {
    renderWithProviders(<GongPage />);
    await sheet();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(5);
    act(() => fireEvent.click(buttons[0]));
    expect(sliderText(X.play.force)).toMatch(/^1\b/);
    expect(status()).toContain(filled(S.plain, { first: "22", now: "22" }));
  });

  it("previews the struck sheet, no controls", async () => {
    renderWithProviders(<GongPreview paused />);
    expect(await sheet()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

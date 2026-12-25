/**
 * The page of the picture on nails against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawing, whose cord spells the word it is drawn for; every equation explained; the
 * hangings that hold and fall; winding by hand; the undoing over time; the check cases' "Set it up"; the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, within } from "@testing-library/react";
import { E, legends, mockExperiments } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { lasts, momentAt, nailsAt, SCENE, strands, type Point } from "./picturenails-cord";
import { PicturenailsPage, PicturenailsPreview } from "./picturenails-page";
import { byHalves, opposite } from "./simulate/picturenails";

const J = E.picturenails;
const P = J.play;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const button = (name: string) => screen.getByRole("button", { name });
/** What the page tells the reader: its first status; the tiles' own live region follows it. */
const status = () => screen.getAllByRole("status")[0];
const press = (name: string) => act(() => fireEvent.click(button(name)));
const scene = () => screen.findByRole("img", { name: J.view_scene });
const turnsThere = () =>
  within(screen.getByRole("list", { name: J.word.label }))
    .getAllByRole("listitem")
    .filter((item) => item.dataset.there === "true");
/** jsdom has no matchMedia; here it answers as the browser of a reader who asked for reduced motion: a pulled nail shows
 *  its end at once. */
const stillReader = () =>
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: query === "(prefers-reduced-motion: reduce)",
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  }));

/** The word a drawn way spells: which nails it passes above, and which way. */
function spelt(points: readonly Point[], nails: number): string {
  let word = "";
  for (let k = 1; k < points.length; k++) {
    const [[ax, ay], [bx, by]] = [points[k - 1], points[k]];
    nailsAt(nails).forEach((x, nail) => {
      if (ax < x === bx < x || Math.max(ay, by) >= SCENE.nailY) return;
      word += bx > ax ? "abcd"[nail] : opposite("abcd"[nail]);
    });
  }
  return word;
}

beforeEach(() => mockExperiments());
afterEach(() => vi.unstubAllGlobals());

describe("the cord as it is drawn", () => {
  it("goes round the nails as its word says, inside the drawing", () => {
    const hangings: [number, string][] = [
      [2, "ab"],
      [2, byHalves("ab")],
      [3, byHalves("abc")],
      [4, byHalves("abcd")],
      [4, "d".repeat(24)],
    ];
    for (const [nails, word] of hangings) {
      const points = strands(word, nails, momentAt({ word, gone: "", pulling: "" }, 0), 0).flatMap((s) => s.points);
      expect(spelt(points, nails)).toBe(word);
      for (const [x, y] of points) {
        expect(x).toBeGreaterThan(5);
        expect(x).toBeLessThan(SCENE.width - 5);
        expect(y).toBeGreaterThan(5);
        expect(y).toBeLessThanOrEqual(SCENE.hookY);
      }
    }
  });

  it("loses the pulled nail's turns first, then pair after pair, and falls last", () => {
    const pull = { word: byHalves("abc"), gone: "", pulling: "a" };
    const end = lasts(pull);
    const left = Array.from({ length: 41 }, (_, k) => momentAt(pull, (k / 40) * end).live.length);
    expect(left[0]).toBe(10);
    expect(left.at(-1)).toBe(0);
    left.slice(1).forEach((count, k) => expect(count).toBeLessThanOrEqual(left[k]));
    expect(momentAt(pull, end).fallenBy).toBe(1);
  });
});

describe("two nails, and one is not enough", () => {
  it("draws the picture on two nails, every equation explained, and hangs at first", async () => {
    renderWithProviders(<PicturenailsPage />);
    await scene();
    // Two in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(10);
    expect(status()).toHaveTextContent(fill(P.status.hangs, { turns: "2" }));
    expect(turnsThere()).toHaveLength(2);
  });

  it("still hangs on the other nail as usual, and falls once both are gone", async () => {
    stillReader();
    renderWithProviders(<PicturenailsPage />);
    await scene();
    press(fill(P.pull, { nail: "1" }));
    expect(status()).toHaveTextContent(fill(P.status.still, { nails: "1", turns: "1" }));
    expect(button(fill(P.pull, { nail: "1" }))).toBeDisabled();
    press(fill(P.pull, { nail: "2" }));
    expect(status()).toHaveTextContent(fill(P.status.falls, { nails: "1 + 2" }));
  });

  it("falls from either nail with the trick", async () => {
    stillReader();
    renderWithProviders(<PicturenailsPage />);
    await scene();
    press(P.presets.any_one);
    expect(screen.getByText(fill(P.enough, { sets: "1 · 2" }))).toBeInTheDocument();
    for (const nail of ["1", "2"]) {
      press(fill(P.pull, { nail }));
      expect(status()).toHaveTextContent(fill(P.status.falls, { nails: nail }));
      expect(turnsThere()).toHaveLength(0);
      press(P.back);
      expect(turnsThere()).toHaveLength(4);
    }
  });

  it("winds by hand, takes a turn straight back off, and unwinds", async () => {
    renderWithProviders(<PicturenailsPage />);
    await scene();
    press(P.unwind);
    expect(status()).toHaveTextContent(P.status.none);
    expect(button(fill(P.pull, { nail: "1" }))).toBeDisabled();
    press(fill(P.wind, { nail: "1" }));
    press(fill(P.wind, { nail: "2" }));
    press(fill(P.wind_back, { nail: "2" }));
    expect(turnsThere()).toHaveLength(1);
    press(fill(P.wind, { nail: "2" }));
    press(fill(P.wind_back, { nail: "1" }));
    press(fill(P.wind_back, { nail: "2" }));
    expect(screen.getByText(fill(P.enough, { sets: "1 · 2" }))).toBeInTheDocument();
  });

  it("moves when a nail is pulled, and can be paused", async () => {
    renderWithProviders(<PicturenailsPage />);
    await scene();
    press(P.presets.any_one);
    press(fill(P.pull, { nail: "2" }));
    expect(status()).toHaveTextContent(fill(P.status.moving, { nail: "2" }));
    press("Pause");
    expect(screen.queryByRole("button", { name: "Pause" })).not.toBeInTheDocument();
  });

  it("takes up to four nails and says how many must go", async () => {
    renderWithProviders(<PicturenailsPage />);
    await scene();
    act(() => fireEvent.click(screen.getByRole("radio", { name: "3" })));
    press(P.presets.any_two);
    expect(screen.getByText(fill(P.enough, { sets: "1 + 2 · 1 + 3 · 2 + 3" }))).toBeInTheDocument();
    act(() => fireEvent.click(screen.getByRole("radio", { name: "4" })));
    press(P.presets.any_one);
    expect(turnsThere()).toHaveLength(16);
  });

  it("sets a check case up, its nails and its cord", async () => {
    renderWithProviders(<PicturenailsPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[2]));
    expect(turnsThere()).toHaveLength(22);
    expect(screen.getByRole("radio", { name: "4" })).toBeChecked();
  });

  it("previews the trick, without a control", async () => {
    renderWithProviders(<PicturenailsPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryAllByRole("button")).toHaveLength(0);
  });
});

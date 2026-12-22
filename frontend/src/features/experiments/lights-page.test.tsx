/**
 * All the lights on against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the board, the trick's drawing and every
 * equation explained, the page's first start ready with lamps 3 and 5 on, 3
 * presses to all on and 4 to all off; keys 6, 2 and 4 in any order light all
 * seven; a key pressed twice changes nothing; "Solve" and "Again"; six lamps
 * with one lamp lit cannot be solved, a quarter of the starts can; Anderson
 * and Feil's f on 5 × 5 in 6 presses and all on to all off in 15; and the
 * preview.
 *
 * "Solve" is read for a reader who asked for reduced motion, for whom it
 * presses its keys at once, so no frame has to be waited for.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { LightsPage, LightsPreview } from "./lights-page";

const L = E.lights;
const P = L.play;
const fill = (line: string, values: Record<string, string | number>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, String(value)), line);
/** The play's line under its controls (the frame has a status of its own). */
const status = () =>
  screen
    .getAllByRole("status")
    .map((s) => s.textContent ?? "")
    .find((s) => s.includes(" lamps "));
const press = (name: string | RegExp) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const key = (k: number) => press(new RegExp(`^Key ${k},`));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const ready = () => screen.findByRole("group", { name: L.view_board });
/** Every figure tile's text whose label is `label`. */
const tile = (label: string) =>
  screen
    .getAllByText(label)
    .map((el) => el.closest(".\\@container")?.textContent)
    .filter(Boolean)
    .join(" | ");
const FIRST = fill(P.status.open_other, { lit: 2, n: 7, fewest: 3 });

beforeEach(() => {
  mockExperiments();
  // jsdom has no matchMedia; here it answers as a reader's browser who asked for reduced motion.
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
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("all the lights on", () => {
  it("draws the board and the trick, every equation explained, the first start ready", async () => {
    renderWithProviders(<LightsPage />);
    await ready();
    expect(screen.getByRole("img", { name: L.view_trick })).toBeInTheDocument();
    // Seven in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(15);
    expect(status()).toBe(FIRST);
    expect(sliderText(P.size_ring)).toMatch(/^7\b/);
    expect(tile(P.lit)).toContain(fill(P.of, { n: 7 }));
    expect(tile(P.fewest)).toContain(fill(P.other, { goal: P.goals.off, k: 4 }));
    expect(tile(P.share)).toContain(fill(P.starts, { some: 128, all: 128 }));
    expect(screen.getAllByRole("button", { name: /^Key \d,/ })).toHaveLength(7);
  });

  it("lights all seven with keys 6, 2 and 4, in any order", async () => {
    renderWithProviders(<LightsPage />);
    await ready();
    key(6);
    key(2);
    expect(status()).toBe(fill(P.status.open_one, { lit: 4, n: 7 }));
    key(4);
    expect(status()).toBe(fill(P.status.done_on, { n: 7, made: 3 }));
    expect(screen.getByRole("button", { name: P.solve })).toBeDisabled();
  });

  it("changes nothing when a key is pressed twice, and starts again", async () => {
    renderWithProviders(<LightsPage />);
    await ready();
    key(1);
    expect(status()).not.toBe(FIRST);
    key(1);
    expect(status()).toBe(FIRST);
    expect(tile(P.made)).toContain(fill(P.odd, { k: 0 }));
    expect(screen.getByRole("button", { name: "Key 1, pressed 2 times" })).toBeInTheDocument();
    press(P.again);
    expect(screen.getByRole("button", { name: "Key 1, pressed 0 times" })).toBeInTheDocument();
  });

  it("solves at once, and puts all seven out in four presses", async () => {
    renderWithProviders(<LightsPage />);
    await ready();
    pick(P.goals.off);
    expect(status()).toBe(fill(P.status.open_other, { lit: 2, n: 7, fewest: 4 }));
    press(P.solve);
    await waitFor(() => expect(status()).toBe(fill(P.status.done_off, { n: 7, made: 4 })));
    press(P.new);
    expect(status()).not.toBe(fill(P.status.done_off, { n: 7, made: 4 }));
  });

  it("sets up the cases: six lamps stuck, a quarter solvable; f in 6; all on to all off in 15", async () => {
    renderWithProviders(<LightsPage />);
    await ready();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    await waitFor(() => expect(status()).toBe(fill(P.status.stuck, { lit: 1, n: 6, share: 25 })));
    act(() => fireEvent.click(buttons[1]));
    await waitFor(() => expect(screen.getByRole("radio", { name: P.shapes.grid })).toBeChecked());
    expect(status()).toBe(fill(P.status.open_other, { lit: 8, n: 25, fewest: 6 }));
    expect(sliderText(P.size_grid)).toMatch(/^5\b/);
    act(() => fireEvent.click(buttons[5]));
    await waitFor(() => expect(status()).toBe(fill(P.status.open_other, { lit: 25, n: 25, fewest: 15 })));
    expect(tile(P.ways)).toContain("4");
  });

  it("previews the ring being solved, no controls", async () => {
    renderWithProviders(<LightsPreview paused />);
    expect(await screen.findByRole("img", { name: L.view_board })).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

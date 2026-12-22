/**
 * Who sorts faster? against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the race, the trick's drawing and every equation
 * explained, the page's twenty cards ready with 88 pairs the wrong way round,
 * 61.1 bits, 62 at least and the four means; the race run to its end, merge
 * sort first with 61 and bubble sort last with 190; a single step and back; a
 * sorted deck, bubble sort first with 19 and quicksort last with 190; a million
 * cards at a hundred million a second, 83.3 minutes against 187 ms; the check cases' "Set it up"; and the preview.
 *
 * The race is read for a reader who asked for reduced motion, for whom it runs
 * to its end at once, so no frame has to be waited for.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { SortingPage, SortingPreview } from "./sorting-page";

const S = E.sorting;
const P = S.play;
const M = S.methods;
const fill = (line: string, values: Record<string, string | number>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, String(value)), line);
/** The race's line under its controls (the many cards' line speaks of "a second"). */
const status = () =>
  screen
    .getAllByRole("status")
    .map((s) => s.textContent ?? "")
    .find((s) => !s.includes(" a second"));
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const ready = () => screen.findByRole("img", { name: S.view_race });
/** Every figure tile's text whose label is `label` (a method's name is a lane's and a key's too). */
const tile = (label: string) =>
  screen
    .getAllByText(label)
    .map((el) => el.closest(".\\@container")?.textContent)
    .filter(Boolean)
    .join(" | ");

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

describe("who sorts faster?", () => {
  it("draws the race and the trick, every equation explained, the first deck ready", async () => {
    renderWithProviders(<SortingPage />);
    await ready();
    expect(screen.getByRole("img", { name: S.view_trick })).toBeInTheDocument();
    // Seven in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(15);
    expect(status()).toBe(fill(P.status.ready, { n: 20, wrong: 88 }));
    expect(sliderText(P.cards)).toMatch(/^20\b/);
    expect(tile(P.bits)).toContain("61.1");
    expect(tile(P.bits)).toContain(fill(P.orders_note, { orders: "2.43·10¹⁸" }));
    expect(tile(P.bound)).toContain("62");
    const means = ["181.0", "111.4", "63.5", "71.1"];
    [M.bubble, M.insertion, M.merge, M.quick].forEach((name, i) => {
      expect(tile(fill(P.mean, { method: name }))).toContain(means[i]);
    });
    expect(tile(fill(P.mean, { method: M.merge }))).toContain(fill(P.worst, { most: 69 }));
  });

  it("runs the race to its end: merge sort first with 61, bubble sort last with 190", async () => {
    renderWithProviders(<SortingPage />);
    await ready();
    press("Start");
    const over = fill(P.status.over, { first: M.merge, fewest: 61, last: M.bubble, most: 190 });
    await waitFor(() => expect(status()).toBe(over));
    expect(screen.getByRole("button", { name: P.step })).toBeDisabled();
    press(P.again);
    await waitFor(() => expect(status()).toBe(fill(P.status.ready, { n: 20, wrong: 88 })));
  });

  it("takes one step at a time: after one comparison no method is done", async () => {
    renderWithProviders(<SortingPage />);
    await ready();
    press(P.step);
    expect(status()).toBe(fill(P.status.none, { k: 1 }));
    press(P.new);
    await waitFor(() => expect(status()).toMatch(/^20 cards, \d+ pairs/));
    expect(status()).not.toBe(fill(P.status.ready, { n: 20, wrong: 88 }));
  });

  it("sorts a sorted deck: bubble sort done after 19, quicksort last with 190", async () => {
    renderWithProviders(<SortingPage />);
    await ready();
    pick(P.orders.sorted);
    await waitFor(() => expect(status()).toBe(fill(P.status.ready, { n: 20, wrong: 0 })));
    press("Start");
    const over = fill(P.status.over, { first: M.bubble, fewest: 19, last: M.quick, most: 190 });
    await waitFor(() => expect(status()).toBe(over));
  });

  it("times a million cards: at a hundred million a second 83.3 minutes against 187 ms", async () => {
    renderWithProviders(<SortingPage />);
    await ready();
    const times = tile(M.bubble);
    expect(times).toContain("83.3");
    expect(times).toContain(S.units.min);
    // 0.187 s and 0.185 s, said in milliseconds.
    expect(tile(M.merge)).toContain(`187${S.units.ms}`);
    expect(tile(S.many.bound)).toContain(`185${S.units.ms}`);
    expect(sliderText(S.many.cards)).toMatch(/^1,000,000\b/);
  });

  it("sets up the cases: twenty reversed, then sixteen cards", async () => {
    renderWithProviders(<SortingPage />);
    await ready();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    await waitFor(() => expect(screen.getByRole("radio", { name: P.orders.reversed })).toBeChecked());
    expect(status()).toBe(fill(P.status.ready, { n: 20, wrong: 190 }));
    act(() => fireEvent.click(buttons[2]));
    await waitFor(() => expect(sliderText(P.cards)).toMatch(/^16\b/));
  });

  it("previews the race, no controls", async () => {
    renderWithProviders(<SortingPreview paused />);
    expect(await screen.findByRole("img", { name: S.view_race })).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

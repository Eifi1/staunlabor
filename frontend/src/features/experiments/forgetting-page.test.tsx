/**
 * The page of how fast one forgets against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the
 * drawings, every equation explained; 12 facts left at the start and 17 with the best gap; too long a gap, none, another test
 * day; the days passing, on the test's own frames; Ebbinghaus's hour; the check cases' "Set it up"; the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { ForgettingPage, ForgettingPreview } from "./forgetting-page";

const X = E.forgetting;
const P = X.play;
/** Found as the library reads a text: its hard spaces as plain ones. */
const plain = (text: string) => text.replace(/\u00a0/g, " ");
const fill = (line: string, values: Record<string, string>) =>
  plain(Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line));
const says = (key: "early" | "late" | "best", known: string, without: string) =>
  fill(P.status[key], { known, without, all: "32" });
const scene = () => screen.findByRole("img", { name: X.view_cards });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));

let reduced = true;
let frames: FrameRequestCallback[] = [];
let clock = 0;
/** Runs so many frames of a tenth of a second. */
function pass(count: number) {
  for (let i = 0; i < count && frames.length > 0; i++) {
    const due = frames;
    frames = [];
    clock += 100;
    act(() => due.forEach((frame) => frame(clock)));
  }
}

beforeEach(() => {
  mockExperiments();
  reduced = true;
  frames = [];
  clock = performance.now();
  vi.stubGlobal("requestAnimationFrame", (frame: FrameRequestCallback) => frames.push(frame));
  vi.stubGlobal("cancelAnimationFrame", () => {
    frames = [];
  });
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
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("how fast one forgets", () => {
  it("draws the cards and the curves, every equation explained, 12 facts left on the test day", async () => {
    renderWithProviders(<ForgettingPage />);
    const view = within(await scene());
    expect(view.getByText(plain(P.with_a_day))).toBeInTheDocument();
    expect(view.getByText(fill(P.known, { known: "12", all: "32" }))).toBeInTheDocument();
    expect(view.getByText(fill(P.known, { known: "10", all: "32" }))).toBeInTheDocument();
    for (const name of [X.view_gap, X.view_saved, X.view_curves, X.view_best]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // Four in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    expect(screen.getByText(says("early", "12", "10"))).toBeInTheDocument();
  });

  it("finds the best gap of 17 days, and says which way it lies from a longer one", async () => {
    renderWithProviders(<ForgettingPage />);
    await scene();
    press(P.best);
    expect(await screen.findByText(says("best", "17", "10"))).toBeInTheDocument();
    expect(sliderText(P.gap)).toMatch(/^17\b/);
    expect(screen.getByRole("button", { name: P.best })).toBeDisabled();
    setSlider(P.gap, "105");
    expect(await screen.findByText(says("late", "13", "10"))).toBeInTheDocument();
  });

  it("names the best gap to one who repeats at once, and follows the test day", async () => {
    renderWithProviders(<ForgettingPage />);
    await scene();
    setSlider(P.gap, "0");
    const none = { known: "10", all: "32", best: "17", most: "17" };
    expect(await screen.findByText(fill(P.status.none, none))).toBeInTheDocument();
    setSlider(P.delay, "350");
    const year = { known: "1", all: "32", best: "24", most: "6" };
    expect(await screen.findByText(fill(P.status.none, year))).toBeInTheDocument();
  });

  it("lets the days pass and stops on the test day", async () => {
    reduced = false;
    renderWithProviders(<ForgettingPage />);
    await scene();
    press(PLAY.start);
    pass(20);
    expect(screen.getByText(/^Day \d+ after the repeat/)).toBeInTheDocument();
    pass(400);
    await waitFor(() => expect(screen.getByText(says("early", "12", "10"))).toBeInTheDocument());
  });

  it("sets up Ebbinghaus's hour and the crossing", async () => {
    renderWithProviders(<ForgettingPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    await waitFor(() => expect(sliderText(X.left.after)).toMatch(/^1\.05\b/));
    act(() => fireEvent.click(buttons[4]));
    // Seven days on, the two curves are about to cross: as many cards in both rows.
    expect(await screen.findByText(says("late", "27", "27"))).toBeInTheDocument();
  });

  it("previews the days passing, no controls", async () => {
    renderWithProviders(<ForgettingPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

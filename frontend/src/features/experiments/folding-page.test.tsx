/**
 * The page of the thread that folds itself against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; the thread of eight folded by hand, a change
 * refused, the best shape laid and lost again; the thread of four left to itself; the check cases' "Set it up"; a protein
 * short enough to try everything; and the preview.
 *
 * Read for a reader who asked for reduced motion: nothing moves before the reader starts it.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { FoldingPage, FoldingPreview } from "./folding-page";

const X = E.folding;
const S = X.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent)
    .join(" ");
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
/** Chooses a thread: the speeds have a 4 too. */
const pick = (name: string) => {
  const threads = screen.getByRole("radiogroup", { name: X.play.beads });
  act(() => fireEvent.click(within(threads).getByRole("radio", { name })));
};
const scene = () => screen.findByRole("img", { name: X.view_fold });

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

describe("the thread that folds itself", () => {
  it("draws the thread, the funnel and both charts, every equation explained, stretched out at first", async () => {
    renderWithProviders(<FoldingPage />);
    await scene();
    for (const name of [X.view_funnel, X.view_years, X.view_warmth]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // Four in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    expect(status()).toContain(fill(S.none, { goal: "9" }));
    expect(status()).toContain(
      fill(X.all.longer, { n: "100", shapes: "2.7 · 10⁹⁵", years: "8.4 · 10⁷⁵", age: "1.4 · 10¹⁰" }),
    );
  });

  it("folds the thread of eight by hand with four turns to the left, and refuses a turn into itself", async () => {
    renderWithProviders(<FoldingPage />);
    await scene();
    pick("8");
    expect(status()).toContain(fill(S.none, { goal: "3" }));
    for (const bead of [2, 3, 6, 7]) {
      setSlider(X.play.bead, bead);
      press(X.play.left);
    }
    expect(status()).toContain(fill(S.best, { now: "3", goal: "3" }));
    press(X.play.left);
    expect(status()).toContain(fill(S.refused, { now: "3", goal: "3" }));
  });

  it("lays the best shape, and says so when it is lost again", async () => {
    renderWithProviders(<FoldingPage />);
    await scene();
    press(X.play.best);
    expect(status()).toContain(fill(S.best, { now: "9", goal: "9" }));
    // The last bead turned out of the fold takes two contacts with it.
    setSlider(X.play.bead, 19);
    press(X.play.left);
    expect(status()).toContain(fill(S.lost, { now: "7", goal: "9" }));
    press(X.play.straight);
    expect(status()).toContain(fill(S.none, { goal: "9" }));
  });

  it("lets the thread of four fold itself, and stops at the best shape", { timeout: 180_000 }, async () => {
    renderWithProviders(<FoldingPage />);
    await scene();
    pick("4");
    press("Start");
    await waitFor(() => expect(status()).toContain(fill(S.found, { now: "1", goal: "1", steps: "29" })), {
      timeout: 60_000,
    });
  });

  it("sets up the run that finds nine contacts, and the shortest protein that outlasts the universe", async () => {
    renderWithProviders(<FoldingPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[2]));
    expect(status()).toContain(fill(S.found, { now: "9", goal: "9", steps: "73,308" }));
    act(() => fireEvent.click(buttons[5]));
    expect(sliderText(X.all.residues)).toMatch(/^32\b/);
    expect(status()).toContain(
      fill(X.all.longer, { n: "32", shapes: "3.4 · 10³⁰", years: "1.1 · 10¹¹", age: "1.4 · 10¹⁰" }),
    );
  });

  it("has a protein of 20 amino acids try everything in under a year", async () => {
    renderWithProviders(<FoldingPage />);
    await scene();
    setSlider(X.all.residues, 20);
    expect(status()).toContain(
      fill(X.all.shorter, { n: "20", shapes: "1.2 · 10¹⁹", years: "0.39", age: "1.4 · 10¹⁰" }),
    );
  });

  it("previews the folded thread, no controls", async () => {
    renderWithProviders(<FoldingPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

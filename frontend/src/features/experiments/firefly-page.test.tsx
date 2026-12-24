/**
 * The thousand fireflies' page against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the four drawings, every equation explained; all clocks out of step at the start;
 * on by five rounds at a time until all flash as one after ten; what the page says of no push, of a meadow in
 * parts and of two fireflies; a new draw and the restart; the check cases' "Set it up"; and the preview.
 *
 * Read for a reader who asked for reduced motion, so the clock stands until Start is pressed.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { FireflyPage, FireflyPreview } from "./firefly-page";

const X = E.firefly;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const said = (key: keyof typeof X.play.status, values: Record<string, string> = {}) => fill(X.play.status[key], values);
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const meadow = () => screen.findByRole("img", { name: X.view_meadow });
const status = async (words: string) => await waitFor(() => expect(screen.getByText(words)).toBeInTheDocument());
/** A figure's tile, by its label: everything it says. */
const tile = (label: string) => screen.getByText(label).closest(".\\@container")?.textContent ?? "";
const SKIP = fill(X.play.skip, { rounds: "5" });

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

describe("the thousand fireflies", () => {
  it("draws the meadow, the flashes and the trick, every equation explained, all clocks out of step", async () => {
    renderWithProviders(<FireflyPage />);
    await meadow();
    for (const name of [X.view_chart, X.view_jump, X.view_pair]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // Four in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    expect(sliderText(X.play.push)).toMatch(/^15\b/);
    expect(sliderText(X.play.bend)).toMatch(/^3\b/);
    expect(sliderText(X.play.reach)).toMatch(/^100\b/);
    await status(said("start"));
    expect(tile(X.play.together_tile)).toContain(X.play.not_yet);
    expect(screen.queryByText(X.play.standoff_tile)).not.toBeInTheDocument();
  });

  it("flashes as one after ten rounds, and starts again from the same clocks or from new ones", async () => {
    renderWithProviders(<FireflyPage />);
    await meadow();
    press(SKIP);
    await status(said("crowd", { largest: "76", flashes: "80" }));
    press(SKIP);
    press(SKIP);
    await status(said("together", { all: "1,000", rounds: "10.1" }));
    expect(tile(X.play.together_tile)).toContain("20.2");
    expect(tile(X.play.largest_tile)).toContain("100");
    press(X.play.again);
    await status(said("start"));
  }, 60_000);

  it("says what no push and a meadow in parts come to", async () => {
    renderWithProviders(<FireflyPage />);
    await meadow();
    setSlider(X.play.push, 0);
    await status(said("alone"));
    setSlider(X.play.push, 15);
    pick("10");
    setSlider(X.play.reach, 5);
    await status(said("parts", { parts: "10", largest: "0" }));
    expect(screen.getByText(X.play.caption_few)).toBeInTheDocument();
  });

  it("shows two fireflies leaving the place where neither catches up, or staying put", async () => {
    renderWithProviders(<FireflyPage />);
    await meadow();
    pick("2");
    setSlider(X.play.bend, 0);
    press(SKIP);
    await status(said("straight", { second: "56", still: "57" }));
    expect(tile(X.play.standoff_tile)).toContain("57");
    setSlider(X.play.bend, 3);
    press(SKIP);
    await waitFor(() => expect(screen.getByText(/both flash at once, and so it stays/)).toBeInTheDocument());
  });

  it("runs, pauses and begins again", async () => {
    renderWithProviders(<FireflyPage />);
    await meadow();
    press("Start");
    await waitFor(() => expect(tile(X.play.time_tile)).not.toContain("0.0"), { timeout: 60_000 });
    press("Pause");
    press("Start again");
    await waitFor(() => expect(screen.getByRole("button", { name: "Pause" })).toBeInTheDocument());
    press("Pause");
  }, 180_000);

  it("sets up the check cases: the crowd of 1990, and the pair that takes thirteen flashes", async () => {
    renderWithProviders(<FireflyPage />);
    await meadow();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    await waitFor(() => expect(sliderText(X.play.push)).toMatch(/^30\b/));
    press(SKIP);
    press(SKIP);
    await status(said("together", { all: "100", rounds: "8.4" }));
    act(() => fireEvent.click(buttons[5]));
    await waitFor(() => expect(tile(X.play.growth_tile)).toContain("1.8"));
    press(SKIP);
    press(SKIP);
    await status(said("both", { rounds: "5.7" }));
  });

  it("previews the thousand on their way to one flash, no controls", async () => {
    renderWithProviders(<FireflyPreview paused />);
    expect(await meadow()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

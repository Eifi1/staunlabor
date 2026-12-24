/**
 * The page on the flock without a leader against a mocked engine whose answer is the
 * real engine's (`src/test/experiments.ts`): the three drawings, every equation
 * explained; the start, everybody flying anywhere; a step, a fright and the start
 * again; the status lines for each kind of flock; the check cases' "Set it up"; the
 * preview, already agreeing.
 *
 * Read for a reader who asked for reduced motion, so the clock stands until
 * Start is pressed.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { FlockPage, FlockPreview } from "./flock-page";
import { advance, begin, PAST, startle } from "./flock-run";
import type { Flock } from "./simulate/flock";

const X = E.flock;
const FLOCK: Flock = { error_deg: 20, spacing: 1, sight: "seven" };
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const said = (key: keyof typeof X.play.status, values: Record<string, string> = {}) => fill(X.play.status[key], values);
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const flock = () => screen.findByRole("img", { name: X.view_flock });
/** A figure's tile, by its label: everything it says. */
const tile = (label: string) => screen.getByText(label).closest(".\\@container")?.textContent ?? "";
const step = (n: number) => fill(X.scene.step, { step: String(n) });
const status = async (words: string) => await waitFor(() => expect(screen.getByText(words)).toBeInTheDocument());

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

describe("the flock without a leader", () => {
  it("draws the flock, its order and the trick, every equation explained, all flying anywhere", async () => {
    renderWithProviders(<FlockPage />);
    await flock();
    for (const name of [X.view_order, X.view_trick]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Four in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    expect(sliderText(X.play.error)).toMatch(/^20\b/);
    expect(sliderText(X.play.spacing)).toMatch(/^1\b/);
    expect(screen.getByText(step(0))).toBeInTheDocument();
    expect(screen.getByText(said("one", { order: "91" }))).toBeInTheDocument();
    expect(tile(X.play.order_tile)).toMatch(/9\s*%/);
    expect(tile(X.play.long_tile)).toContain("91");
    expect(tile(X.play.ceiling_tile)).toContain("98");
    expect(tile(X.play.watched_tile)).toContain("7");
    expect(screen.queryByText(X.play.seen_tile)).not.toBeInTheDocument();
  });

  it("keeps the last four hundred steps, and flies on in disorder after a fright", () => {
    const run = advance(begin(2008), FLOCK, 410);
    expect([run.now.steps, run.past.length]).toEqual([410, PAST + 1]);
    expect(run.past[PAST]).toBeGreaterThan(0.7);
    const scared = startle(run);
    expect([scared.seed, scared.now.steps, scared.past.length]).toEqual([2009, 410, PAST + 1]);
    expect(scared.past[PAST]).toBeLessThan(0.15);
    expect(scared.now.x).toBe(run.now.x);
  });

  it("says what each kind of flock comes to", async () => {
    renderWithProviders(<FlockPage />);
    await flock();
    setSlider(X.play.error, 0);
    await status(said("still"));
    setSlider(X.play.error, 50);
    await status(said("loose", { order: "58" }));
    setSlider(X.play.error, 60);
    await status(said("groups", { order: "45" }));
    setSlider(X.play.error, 180);
    await status(said("none", { order: "4", chance: "4" }));
    // The seven nearest do not notice the spacing; a circle does.
    setSlider(X.play.error, 40);
    setSlider(X.play.spacing, 2);
    await status(said("loose", { order: "75" }));
    act(() => fireEvent.click(screen.getByRole("radio", { name: X.play.sight_distance })));
    await status(said("apart", { order: "33", seen: "0.8", close: "89", spacing: "0.5" }));
    expect(tile(X.play.seen_tile)).toContain("0.8");
    setSlider(X.play.spacing, 0.5);
    await status(said("one", { order: "89" }));
    setSlider(X.play.error, 100);
    await status(said("groups", { order: "40" }));
    setSlider(X.play.error, 130);
    await status(said("none", { order: "9", chance: "4" }));
  });

  it("flies, takes fright and begins again", async () => {
    renderWithProviders(<FlockPage />);
    await flock();
    press("Start");
    await waitFor(() => expect(screen.queryByText(step(0))).not.toBeInTheDocument(), { timeout: 60_000 });
    press("Pause");
    press("Start again");
    await waitFor(() => expect(screen.getByRole("button", { name: "Pause" })).toBeInTheDocument());
    press("Pause");
    press(X.play.startle);
    await waitFor(() => expect(screen.getByRole("button", { name: "Pause" })).toBeInTheDocument());
  }, 180_000);

  it("sets up the check cases: one step from the same heading, and the flock of 1995", async () => {
    renderWithProviders(<FlockPage />);
    await flock();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    await waitFor(() => expect(screen.getByText(step(1))).toBeInTheDocument());
    expect(tile(X.play.order_tile)).toContain("81");
    expect(tile(X.play.ceiling_tile)).toContain("83");
    act(() => fireEvent.click(buttons[3]));
    await waitFor(() => expect(tile(X.play.long_tile)).toContain("77"));
    expect(sliderText(X.play.spacing)).toMatch(/^0\.5\b/);
    expect(screen.getByText(step(0))).toBeInTheDocument();
  });

  it("previews the flock as it agrees, no controls", async () => {
    renderWithProviders(<FlockPreview paused />);
    expect(await flock()).toBeInTheDocument();
    expect(screen.getByText(step(120))).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

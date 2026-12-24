/**
 * Chance in heredity's page against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the shelf, bottle 1's flies, the paths,
 * the undecided bottles with Buri's counts and the trick's drawing, every equation
 * explained; the run to its end and from the start again; other dice and "As
 * Buri"; other flies and another share; the check cases' "Set it up"; and the
 * preview.
 *
 * It is read for a reader who asked for reduced motion, for whom the generations
 * wait for the Start button, so no frame has to be waited for.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { DriftPage, DriftPreview } from "./drift-page";
import { begin, breed, tally } from "./simulate/drift";

const P = E.drift;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The line under the sliders: how many bottles are decided, and which way. */
const status = () =>
  screen.getAllByRole("status").find((element) => /bottle/.test(element.textContent ?? ""))?.textContent;
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const shelf = () => screen.findByRole("img", { name: P.view_shelf });
/** The page's words for a run of `animals` flies from `seed`, `generations` on. */
const running = (animals: number, seed: number, generations: number) => {
  const p = { animals, share: 0.5 };
  const { history } = breed(p, begin(p, seed), generations);
  const now = tally(p, history[history.length - 1]);
  const words = { g: history.length - 1, lost: now.lost, taken: now.taken, both: now.both };
  const line = now.both === 0 ? P.play.status.done : P.play.status.running;
  return fill(line, Object.fromEntries(Object.entries(words).map(([k, v]) => [k, String(v)])));
};

beforeEach(() => {
  mockExperiments();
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

describe("chance in heredity", () => {
  it("draws the bottles, the flies and the three charts and explains every equation", async () => {
    renderWithProviders(<DriftPage />);
    await shelf();
    for (const view of [P.view_flies, P.view_paths, P.view_both, P.view_trick]) {
      expect(screen.getByRole("img", { name: view })).toBeInTheDocument();
    }
    // Six in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(14);
    expect(status()).toBe(fill(P.play.status.start, { k: "16", m: "32" }));
    expect(screen.getByText(P.model.effective)).toBeInTheDocument();
    expect(screen.getByText(P.sweet.numbers)).toBeInTheDocument();
  });

  it("goes on to where every bottle is decided, and starts again from generation 0", async () => {
    renderWithProviders(<DriftPage />);
    await shelf();
    press(P.play.to_end);
    await waitFor(() => expect(status()).toBe(running(16, 1956, 2000)));
    expect(status()).toMatch(/^After 215 generations every bottle is decided/);
    expect(screen.getByRole("button", { name: P.play.to_end })).toBeDisabled();
    // Buri's dots stand at one half only.
    const dots = () => screen.getByRole("img", { name: P.view_both }).querySelectorAll("circle");
    expect(dots()).toHaveLength(20);
    setSlider(P.play.share, "20");
    await waitFor(() => expect(status()).toBe(fill(P.play.status.start, { k: "6", m: "32" })));
    expect(dots()).toHaveLength(0);
  });

  it("throws other dice, takes other flies, and “As Buri” sets his bottles again", async () => {
    renderWithProviders(<DriftPage />);
    await shelf();
    press(P.play.again);
    press(P.play.to_end);
    await waitFor(() => expect(status()).toBe(running(16, 1957, 2000)));
    // The track is logarithmic from 2 to 100: its input holds the way along it.
    setSlider(P.play.animals, Math.log(4 / 2) / Math.log(100 / 2));
    await waitFor(() => expect(status()).toBe(fill(P.play.status.start, { k: "4", m: "8" })));
    press(P.play.as_buri);
    await waitFor(() => expect(sliderText(P.play.animals)).toMatch(/^16\b/));
    press(P.play.to_end);
    await waitFor(() => expect(status()).toBe(running(16, 1956, 2000)));
  });

  it("sets up nine flies after nineteen generations, and a new copy among a hundred", async () => {
    renderWithProviders(<DriftPage />);
    await shelf();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[2]));
    await waitFor(() => expect(status()).toBe(running(9, 1956, 19)));
    act(() => fireEvent.click(buttons[4]));
    await waitFor(() => expect(status()).toBe(fill(P.play.status.start, { k: "1", m: "100" })));
  });

  it("previews the shelf, no controls", async () => {
    renderWithProviders(<DriftPreview paused />);
    expect(await shelf()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

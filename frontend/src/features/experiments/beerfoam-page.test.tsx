/**
 * The page of foam that falls by the clock against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; the start's fit; another beer that misses, its best
 * curve; the straight line that never fits and its end; the foam falling, on the test's own frames, and at once for reduced
 * motion; the check cases' "Set it up"; the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { BeerfoamPage, BeerfoamPreview } from "./beerfoam-page";

const X = E.beerfoam;
const P = X.play;
/** Found as the library reads a text: its hard spaces as plain ones. */
const plain = (text: string) => text.replace(/\u00a0/g, " ");
const fill = (line: string, values: Record<string, string>) =>
  plain(Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line));
type Fit = "best" | "best_poor" | "good" | "poor";
/** The page's own line: the moment, then how the curve lies to the readings. */
const says = (time: string, height: string, start: string, fit: Fit, misfit: string) =>
  `${fill(P.status.now, { time, height, start })} ${fill(P.status[fit], { misfit })}`;
const scene = () => screen.findByRole("img", { name: X.view_foam });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
/** One choice of a toggle group, whichever role the kit gives it. */
const choose = (name: string) => act(() => fireEvent.click(screen.getByText(name, { selector: "button, button *" })));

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

describe("foam that falls by the clock", () => {
  it("draws the mug and the charts, every equation explained, and starts on the best curve", async () => {
    renderWithProviders(<BeerfoamPage />);
    const view = within(await scene());
    // At 191 s only the first halving lies within the six minutes.
    expect(view.getByText("1/2")).toBeInTheDocument();
    expect(view.queryByText("1/4")).not.toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_halves })).toBeInTheDocument();
    // Three in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(10);
    expect(screen.getByText(says("0", "17.0", "17", "best", "11.1"))).toBeInTheDocument();
    expect(screen.getByRole("button", { name: P.best })).toBeDisabled();
  });

  it("misses the next beer until its own half time is set, and says when a curve fits without being the best", async () => {
    renderWithProviders(<BeerfoamPage />);
    await scene();
    choose(P.beer_augustiner);
    expect(await screen.findByText(says("0", "14.0", "14", "poor", "283.6"))).toBeInTheDocument();
    press(P.best);
    expect(await screen.findByText(says("0", "14.0", "14", "best", "12.5"))).toBeInTheDocument();
    expect(sliderText(P.half)).toMatch(/^85\b/);
    setSlider(P.half, "87");
    expect(await screen.findByText(says("0", "14.0", "14", "good", "12.7"))).toBeInTheDocument();
  });

  it("finds no straight line through the readings, and none of it left after twice the half time", async () => {
    renderWithProviders(<BeerfoamPage />);
    const view = within(await scene());
    choose(P.beer_budvar);
    choose(P.law_same);
    press(P.best);
    setSlider(P.time, "360");
    expect(await screen.findByText(says("360", "0.0", "14", "best_poor", "160.7"))).toBeInTheDocument();
    expect(view.getByText("1/2")).toBeInTheDocument();
    expect(screen.getByText(P.gone_tile)).toBeInTheDocument();
    expect(screen.queryByText(P.tau_tile)).not.toBeInTheDocument();
  });

  it("lets the foam fall through its six minutes and stops there", async () => {
    reduced = false;
    renderWithProviders(<BeerfoamPage />);
    await scene();
    press(PLAY.start);
    pass(20);
    expect(screen.queryByText(says("0", "17.0", "17", "best", "11.1"))).not.toBeInTheDocument();
    pass(400);
    expect(await screen.findByText(says("360", "4.6", "17", "best", "11.1"))).toBeInTheDocument();
    press(PLAY.restart);
    expect(await screen.findByText(says("0", "17.0", "17", "best", "11.1"))).toBeInTheDocument();
  });

  it("goes to the end at once for a reader who asked for reduced motion", async () => {
    renderWithProviders(<BeerfoamPage />);
    await scene();
    press(PLAY.start);
    expect(await screen.findByText(says("360", "4.6", "17", "best", "11.1"))).toBeInTheDocument();
  });

  it("sets up the check cases' beer, rule, half time and moment", async () => {
    renderWithProviders(<BeerfoamPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    expect(await screen.findByText(says("0", "14.0", "14", "best_poor", "24.4"))).toBeInTheDocument();
    act(() => fireEvent.click(buttons[5]));
    await waitFor(() => expect(screen.getByText(says("200", "3.5", "14", "best_poor", "160.7"))).toBeInTheDocument());
  });

  it("previews the foam falling, no controls", async () => {
    renderWithProviders(<BeerfoamPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

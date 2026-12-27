/**
 * The page of the heart of the watch against a mocked engine whose defaults are the real engine's (`src/test/experiments.ts`):
 * the views, every equation explained; the watch upside down, lying flat and at 220°; the old pair of steel and brass in the
 * warmth, both faults at once; the check cases' "Set it up"; the run; and the preview.
 *
 * But for the run the page is read for a reader who asked for reduced motion.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { useTried } from "./tried";
import { WatchbalancePage, WatchbalancePreview } from "./watchbalance-page";

const G = E.watchbalance;
const { status: STATUS, why: WHY } = G.play;
const scene = () => screen.findByRole("img", { name: G.view_scene });
/** One of the page's status lines says it (the kit's tiles and the notice that nobody has checked it have some too). */
const says = (line: string) =>
  waitFor(() => expect(screen.getAllByRole("status").map((status) => status.textContent)).toContain(line));
const loses = (s: string) => STATUS.loses.replace("{{s}}", s);
const gains = (s: string) => STATUS.gains.replace("{{s}}", s);
const press = (role: "button" | "radio", name: string) => act(() => fireEvent.click(screen.getByRole(role, { name })));

function reduceMotion(reduced: boolean) {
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
}

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
  reduceMotion(true);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("the heart of the watch", () => {
  it("draws the wheel, the rate over its swing and over the warmth, every equation explained", async () => {
    renderWithProviders(<WatchbalancePage />);
    await scene();
    for (const name of [G.view_rate, G.view_warmth]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Three in the background, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(10);
    await says(`${loses("2.9")} ${WHY.spot}`);
  });

  it("gains upside down what it loses upright, and nothing lying flat", async () => {
    renderWithProviders(<WatchbalancePage />);
    await scene();
    press("button", G.play.over);
    await says(`${gains("2.9")} ${WHY.spot}`);
    expect(sliderText(G.play.turn)).toMatch(/^180/);
    press("radio", G.play.flat);
    await says(`${STATUS.right} ${WHY.none}`);
    expect(screen.getByTestId("gravity-away")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: G.play.over })).toBeDisabled();
  });

  it("does not feel its heavy spot at a swing of 220 degrees", async () => {
    renderWithProviders(<WatchbalancePage />);
    await scene();
    setSlider(G.play.amplitude, "220");
    await says(`${STATUS.right} ${WHY.none}`);
  });

  it("loses a minute and a half in the warmth with steel and brass, and names both faults", async () => {
    renderWithProviders(<WatchbalancePage />);
    await scene();
    press("radio", G.play.steel);
    setSlider(G.play.temperature, "30");
    const both = WHY.both.replace("{{spot}}", "−2.9").replace("{{warmth}}", "−87.1");
    await says(`${loses("90.0")} ${both}`);
    setSlider(G.play.imbalance, "0");
    await says(`${loses("87.1")} ${WHY.warmth}`);
    expect(screen.queryByTestId("heavy-spot")).not.toBeInTheDocument();
  });

  it("sets up the swing of 180 degrees and the alloy at 36 degrees", async () => {
    renderWithProviders(<WatchbalancePage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    await says(`${gains("4.4")} ${WHY.spot}`);
    act(() => fireEvent.click(buttons[5]));
    await says(`${loses("7.0")} ${WHY.warmth}`);
    expect(sliderText(G.play.temperature)).toMatch(/^36/);
  });

  it("swings the wheel where motion is welcome", async () => {
    reduceMotion(false);
    renderWithProviders(<WatchbalancePage />);
    await scene();
    const spot = () => screen.getByTestId("heavy-spot").getAttribute("cx");
    const first = spot();
    await waitFor(() => expect(spot()).not.toBe(first), { timeout: 60_000 });
  }, 180_000);

  it("previews the wheel, no controls", async () => {
    renderWithProviders(<WatchbalancePreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

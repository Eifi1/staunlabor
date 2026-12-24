/**
 * The quartz page against a mocked engine whose defaults are the real engine's
 * (`src/test/experiments.ts`): the views, every equation explained; the watch right,
 * cold, too long, a switch short, and tuned again; time running; the check cases' "Set it
 * up"; and the preview.
 *
 * But for the run itself the page is read for a reader who asked for reduced motion.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { QuartzPage, QuartzPreview } from "./quartz-page";
import { useTried } from "./tried";

const P = E.quartz;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const status = () => screen.getAllByRole("status").map((element) => element.textContent);
const scene = () => screen.findByRole("img", { name: P.view_scene });
const right = fill(P.play.status.right, { n: "15", hz: "32,768" });
const setUp = async (which: number) => {
  const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
  expect(buttons).toHaveLength(6);
  act(() => fireEvent.click(buttons[which]));
};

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

describe("the tuning fork in the watch", () => {
  it("draws the open watch, the chart and the trick, every equation explained, and keeps time", async () => {
    renderWithProviders(<QuartzPage />);
    await scene();
    for (const name of [P.view_chart, P.view_trick]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Four in the background, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    expect(status()).toContain(right);
  });

  it("loses in the cold as in the heat", async () => {
    renderWithProviders(<QuartzPage />);
    await scene();
    const loses = fill(P.play.status.loses_month, { s: "35.3" });
    setSlider(P.play.temperature, 5);
    await waitFor(() => expect(status()).toContain(loses));
    setSlider(P.play.temperature, 45);
    await waitFor(() => expect(status()).toContain(loses));
  });

  it("runs twice as fast with a switch fewer, until the fork is tuned again", async () => {
    renderWithProviders(<QuartzPage />);
    await scene();
    setSlider(P.play.stages, 14);
    await waitFor(() => expect(status()).toContain(fill(P.play.status.fast, { steps: "2.000" })));
    setSlider(P.play.stages, 16);
    await waitFor(() => expect(status()).toContain(fill(P.play.status.slow, { steps: "0.500" })));
    setSlider(P.play.thickness, 0.3);
    act(() => fireEvent.click(screen.getByRole("button", { name: P.play.trim })));
    await waitFor(() => expect(status()).toContain(right));
    expect(sliderText(P.play.stages)).toMatch(/^15\b/);
    expect(sliderText(P.play.length)).toMatch(/^2\.837\b/);
  });

  it("sets up the tine a thousandth of a millimetre too long", async () => {
    renderWithProviders(<QuartzPage />);
    await scene();
    await setUp(5);
    await waitFor(() => expect(status()).toContain(fill(P.play.status.loses_day, { s: "53" })));
    expect(sliderText(P.play.length)).toMatch(/^3\.285\b/);
  });

  it("moves both hands on as time runs", { timeout: 180_000 }, async () => {
    reduceMotion(false);
    renderWithProviders(<QuartzPage />);
    const drawn = await scene();
    const before = drawn.innerHTML;
    await waitFor(() => expect(drawn.innerHTML).not.toBe(before), { timeout: 60_000 });
    expect(status()).toContain(right);
  });

  it("previews the open watch, no controls", async () => {
    renderWithProviders(<QuartzPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

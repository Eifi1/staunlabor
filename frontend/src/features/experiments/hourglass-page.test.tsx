/**
 * The hourglass page against a mocked engine whose defaults are the real engine's
 * (`src/test/experiments.ts`): the views, every equation explained; the run stage by
 * stage, by hand and played; the three-minute glass; the check cases' "Set it up";
 * and the preview.
 *
 * But for the run itself the page is read for a reader who asked for reduced
 * motion, for whom the hole stays shut.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { HourglassPage, HourglassPreview } from "./hourglass-page";
import { useTried } from "./tried";

const P = E.hourglass;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const status = () => screen.getAllByRole("status").map((element) => element.textContent);
const scene = () => screen.findByRole("img", { name: P.view_scene });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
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

describe("does falling sand weigh", () => {
  it("draws the glass, the chart and the trick, every equation explained, the hole still shut", async () => {
    renderWithProviders(<HourglassPage />);
    await scene();
    for (const name of [P.view_chart, P.view_trick]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Five in the background, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(13);
    expect(status()).toContain(fill(P.play.status.shut, { sand: "801.4 g" }));
  });

  it("is too light, a hair too heavy, too heavy and as before, taken there by hand", async () => {
    renderWithProviders(<HourglassPage />);
    await scene();
    setSlider(P.play.moment, 20);
    await waitFor(() => expect(status()).toContain(fill(P.play.status.start, { dip: "143.8 g" })));
    setSlider(P.play.moment, 50);
    await waitFor(() => expect(status()).toContain(fill(P.play.status.flow, { air: "108.4 g", flow: "7.9 g" })));
    setSlider(P.play.moment, 80);
    await waitFor(() => expect(status()).toContain(fill(P.play.status.end, { peak: "128.7 g" })));
    setSlider(P.play.moment, 100);
    await waitFor(() => expect(status()).toContain(P.play.status.rest));
  });

  it("runs by itself to the end", { timeout: 180_000 }, async () => {
    reduceMotion(false);
    renderWithProviders(<HourglassPage />);
    await scene();
    await waitFor(() => expect(status()).toContain(P.play.status.rest), { timeout: 60_000 });
    // Any change turns the glass over again.
    setSlider(P.play.height, 10);
    await waitFor(() => expect(status()).not.toContain(P.play.status.rest));
  });

  it("puts a three-minute glass on the scale, whose surplus is micrograms", async () => {
    renderWithProviders(<HourglassPage />);
    await scene();
    press(P.play.timer);
    await waitFor(() => expect(sliderText(P.play.height)).toMatch(/^5\b/));
    expect(status()).toContain(fill(P.play.status.shut, { sand: "19.6 g" }));
    setSlider(P.play.moment, 50);
    await waitFor(() => expect(status()).toContain(fill(P.play.status.flow, { air: "8.6 mg", flow: "3.1 µg" })));
    press(P.play.lab);
    await waitFor(() => expect(status()).toContain(fill(P.play.status.shut, { sand: "801.4 g" })));
  });

  it("sets up the last grain of the three-minute glass", async () => {
    renderWithProviders(<HourglassPage />);
    await scene();
    await setUp(5);
    await waitFor(() => expect(status()).toContain(fill(P.play.status.end, { peak: "7.9 mg" })));
    expect(sliderText(P.play.run)).toMatch(/^180\b/);
  });

  it("previews the run, no controls", async () => {
    renderWithProviders(<HourglassPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

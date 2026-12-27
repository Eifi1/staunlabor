/**
 * The page of the wave in the stadium against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`):
 * the drawings, every equation explained; the figures; the ready-made tries and what a group too small comes to; the check
 * cases' "Set it up", which show one wave, two and none; the run on faked frames; and the preview.
 *
 * The page is read for a reader who asked for reduced motion: it stands still until a button starts it.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { StadiumwavePage, StadiumwavePreview } from "./stadiumwave-page";

const X = E.stadiumwave;
const S = X.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** All status regions together: the kit's stat tiles have empty ones of their own. */
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent)
    .join(" ");
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const scene = () => screen.findByRole("img", { name: X.view_scene });
const setUp = async (at: number) => {
  const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
  expect(buttons).toHaveLength(6);
  act(() => fireEvent.click(buttons[at]));
};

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

describe("the wave in the stadium", () => {
  it("draws the stadium, the chart and the front, every equation explained, the group just up", async () => {
    renderWithProviders(<StadiumwavePage />);
    const view = await scene();
    expect(view.textContent).toContain(fill(X.scene.now, { s: "0.0", up: "30" }));
    expect(screen.getByRole("img", { name: X.view_chart })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_front })).toBeInTheDocument();
    // Four in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    expect(status()).toContain(fill(S.start, { group: "30" }));
    expect(screen.getByText(fill(X.play.seats_s, { seats: "20" }))).toBeInTheDocument();
  });

  it("says that no wave can run where the threshold is out of reach", async () => {
    renderWithProviders(<StadiumwavePage />);
    await scene();
    setSlider(X.play.side_pct, 0);
    expect(screen.getByText(fill(X.play.seats_s, { seats: "15" }))).toBeInTheDocument();
    setSlider(X.play.threshold_pct, 45);
    expect(sliderText(X.play.threshold_pct)).toMatch(/^45/);
    expect(screen.getAllByText(X.play.no_front)).toHaveLength(3);
    expect(screen.getByText(X.play.not_even)).toBeInTheDocument();
  });

  it("sets the check cases up: one wave, two, and none after a rest that is too long", async () => {
    renderWithProviders(<StadiumwavePage />);
    const view = await scene();
    await setUp(0);
    expect(status()).toContain(S.one_cw);
    expect(view.textContent).toContain(fill(X.scene.now, { s: "10.0", up: "400" }));
    await setUp(5);
    expect(status()).toContain(S.two);
    expect(sliderText(X.play.side_pct)).toMatch(/^0/);
    await setUp(4);
    expect(status().replaceAll("\u00a0", " ")).toContain(fill(S.out, { s: "21.2" }).replaceAll("\u00a0", " "));
  });

  it("runs a try on: ten people are too few", async () => {
    vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance"] });
    try {
      renderWithProviders(<StadiumwavePage />);
      await scene();
      press(X.play.try.few);
      expect(status()).toContain(fill(S.start, { group: "10" }));
      act(() => vi.advanceTimersByTime(1500));
      expect(status()).toContain(fill(S.fizzled, { s: "1.0", group: "10", need: "15" }));
    } finally {
      vi.useRealTimers();
    }
  });

  it("previews the wave on its way, no controls", async () => {
    renderWithProviders(<StadiumwavePreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

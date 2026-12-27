/**
 * The page of the fifty weathers for tomorrow against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; the fifty agreeing on tomorrow and disagreeing
 * later; the ordered air, in which they stay together; a better start; another weather; the days running on faked
 * frames; the check cases' "Set it up"; and the preview.
 *
 * Read for a reader who asked for reduced motion, for whom the days stand still, but for the one test that lets them
 * run.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { ForecastPage, ForecastPreview } from "./forecast-page";

const X = E.forecast;
const S = X.play.status;
const DAY = `${X.play.day} (${X.play.days_unit})`;
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent)
    .join(" ");
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
/** Types `value` into a slider's number. */
const typeIn = (name: string, value: string) => {
  const box = screen.getByRole("textbox", { name });
  act(() => fireEvent.change(box, { target: { value } }));
  act(() => fireEvent.blur(box));
};
const skies = () => screen.findByRole("img", { name: X.view_skies });
const heading = (day: string, n: number) => X.view.heading.replace("{{day}}", day).replace("{{n}}", String(n));
const plume = () => screen.getByRole("img", { name: X.view_plume });
/** jsdom has no matchMedia; here it answers as the browser of a reader who did or did not ask for reduced motion. */
const motion = (reduced: boolean) =>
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

beforeEach(() => {
  mockExperiments();
  motion(true);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("fifty weathers for tomorrow", () => {
  it("draws the skies, the days and the two charts of the trick, every equation explained", async () => {
    renderWithProviders(<ForecastPage />);
    await skies();
    for (const name of [X.view_plume, X.view_growth, X.view_told]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // Three in the model, six check cases.
    expect(legends()).toHaveLength(9);
    expect(plume().querySelectorAll("polyline")).toHaveLength(51);
  });

  it("has all fifty agree on tomorrow, and thirty-five of them say rain nearly nine days ahead", async () => {
    renderWithProviders(<ForecastPage />);
    expect((await skies()).textContent).toContain(heading("1.00", 50));
    expect(status()).toContain(S.all_wet);
    expect(status()).toContain(S.came_wet);
    typeIn(DAY, "3");
    expect(status()).toContain(S.all_dry);
    expect(status()).toContain(S.came_dry);
    typeIn(DAY, "8.75");
    expect((await skies()).textContent).toContain(heading("8.75", 35));
    expect(status()).toContain(S.some.replace("{{n}}", "35").replace("{{percent}}", "70"));
    expect(status()).toContain(S.came_wet);
  });

  it("sees to the end in the ordered air, where no error keeps growing", async () => {
    renderWithProviders(<ForecastPage />);
    await skies();
    expect(screen.queryByText(X.play.sees_all)).not.toBeInTheDocument();
    pick(X.play.air_ordered);
    expect(sliderText(X.play.drive)).toMatch(/^4/);
    expect(screen.getByText(X.play.sees_all)).toBeInTheDocument();
    expect(screen.getByText(X.play.no_doubling)).toBeInTheDocument();
  });

  it("keeps the fifty together longer from a better start", async () => {
    renderWithProviders(<ForecastPage />);
    await skies();
    typeIn(DAY, "8.75");
    typeIn(`${X.play.error} (%)`, "1");
    expect((await skies()).textContent).toContain(heading("8.75", 50));
  });

  it("forecasts another weather", async () => {
    renderWithProviders(<ForecastPage />);
    await skies();
    const line = () => plume().querySelector("polyline")!.getAttribute("points");
    const first = line();
    act(() => fireEvent.click(screen.getByRole("button", { name: X.play.other })));
    expect(line()).not.toBe(first);
  });

  it("lets the days run, two seconds a day", async () => {
    motion(false);
    // The frames are taken by hand: each call lets 50 ms pass.
    let now = 0;
    let waiting: FrameRequestCallback[] = [];
    vi.stubGlobal("requestAnimationFrame", (call: FrameRequestCallback) => waiting.push(call));
    vi.stubGlobal("cancelAnimationFrame", () => {});
    renderWithProviders(<ForecastPage />);
    await skies();
    expect(status()).toContain(S.all_wet);
    for (let k = 0; k < 4 * 20; k += 1) {
      const calls = waiting;
      waiting = [];
      now += 50;
      act(() => calls.forEach((call) => call(now)));
    }
    expect(status()).toContain(S.all_dry);
  });

  it("sets up the harder driven air and the thirty of fifty of its check cases", async () => {
    renderWithProviders(<ForecastPage />);
    await skies();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    expect(sliderText(X.play.drive)).toMatch(/^10/);
    act(() => fireEvent.click(buttons[4]));
    expect((await skies()).textContent).toContain(heading("9.00", 30));
  });

  it("previews the skies where they disagree, no controls", async () => {
    renderWithProviders(<ForecastPreview paused />);
    expect((await skies()).textContent).toContain(heading("8.00", 31));
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

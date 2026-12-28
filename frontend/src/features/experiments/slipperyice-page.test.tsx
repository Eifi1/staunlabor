/**
 * Why ice is slippery, the page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the two lanes, the
 * two charts, every equation explained; the push and each line of the status with a setting that gives it; the three balls' buttons; a
 * check case's "Set it up"; the measured points only for the steel ball; the preview.
 *
 * The push is read for a reader who asked for reduced motion, for whom it goes straight to its end, so no frame has to be waited for.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { SlipperyicePage, SlipperyicePreview } from "./slipperyice-page";

const X = E.slipperyice;
const P = X.play;
const S = P.status;
/** Hard spaces as plain ones, on both sides. */
const plain = (text: string) => text.replace(/\u00a0/g, " ");
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const scene = () => screen.findByRole("img", { name: X.view_scene });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
/** Whether the page's own line says so: the kit's tiles have status regions of their own. */
const says = (line: string) =>
  expect(screen.getAllByRole("status").map((region) => plain(region.textContent))).toContain(plain(line));
const slid = (ice: string) => fill(S.slid, { ice, glass: "1.0" });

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

describe("why ice is slippery", () => {
  it("draws the lanes and the charts, every equation explained, and says the two frictions", async () => {
    renderWithProviders(<SlipperyicePage />);
    await scene();
    expect(screen.getByRole("img", { name: X.view_chart })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_trick })).toBeInTheDocument();
    // Four in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    says(fill(S.ready, { ice: "0.035", glass: "0.5" }));
  });

  it("pushes the balls, and says what braked the one on the ice", async () => {
    renderWithProviders(<SlipperyicePage />);
    await scene();
    press(P.push);
    says(`${slid("14.4")} ${S.layer}`);
    setSlider(P.temperature_c, -7);
    // Another ice: nothing pushed yet.
    says(fill(S.ready, { ice: "0.028", glass: "0.5" }));
    press(P.push);
    says(`${slid("18.5")} ${S.best}`);
    setSlider(P.temperature_c, -1);
    press(P.push);
    says(`${slid("13.3")} ${fill(S.groove, { width: "0.43" })}`);
    setSlider(P.temperature_c, -100);
    press(P.push);
    says(`${slid("1.2")} ${S.layer}`);
  });

  it("changes the ball, and shows the measured points for the steel ball only", async () => {
    renderWithProviders(<SlipperyicePage />);
    await scene();
    expect(screen.getByText(X.chart.measured)).toBeInTheDocument();
    press(P.balls.small);
    expect(sliderText(P.radius_mm)).toMatch(/^0\.75\b/);
    expect(sliderText(P.load_n)).toMatch(/^2\.5\b/);
    expect(screen.queryByText(X.chart.measured)).not.toBeInTheDocument();
    press(P.balls.steel);
    expect(screen.getByText(X.chart.measured)).toBeInTheDocument();
  });

  it("sets up the small ball's groove from its check case", async () => {
    renderWithProviders(<SlipperyicePage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[4]));
    says(fill(S.ready, { ice: "0.132", glass: "0.5" }));
    expect(sliderText(P.radius_mm)).toMatch(/^0\.75\b/);
  });

  it("previews the push on both lanes, no controls", async () => {
    renderWithProviders(<SlipperyicePreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

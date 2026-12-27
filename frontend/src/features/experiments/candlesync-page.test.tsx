/**
 * The candles' page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the drawings,
 * every equation explained; two bundles near one another in step and further off in turn, and in turn still when brought
 * back to 2.5 cm; without each other's air as far apart as they began; one bundle still or flickering; the check cases'
 * "Set it up"; and the preview.
 *
 * Read for a reader who asked for reduced motion, so the flames stand still until they are moved on by the button.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { CandlesyncPage, CandlesyncPreview } from "./candlesync-page";

const X = E.candlesync;
const P = X.play;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const scene = () => screen.findByRole("img", { name: X.view_scene });
/** The button that goes on by two seconds, which is some twenty pulses. */
const SKIP = fill(P.skip, { seconds: "2" });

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

describe("the candles that flicker in time", () => {
  it("draws the bundles and the three charts, every equation explained", async () => {
    renderWithProviders(<CandlesyncPage />);
    await scene();
    for (const name of [X.view_trace, X.view_leap]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // In the folded background, so by its label.
    expect(screen.getByLabelText(X.view_count)).toBeInTheDocument();
    // Three in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(10);
    expect(screen.getByText(P.status.start)).toBeInTheDocument();
    expect(sliderText(P.distance)).toMatch(/^2\.2/);
  }, 60_000);

  it("brings two near ones into step, sets them against each other further off, and keeps that at 2.5 cm", async () => {
    renderWithProviders(<CandlesyncPage />);
    await scene();
    press(SKIP);
    expect(await screen.findByText(fill(P.status.together, { hz: "10.1" }))).toBeInTheDocument();
    press(P.far);
    press(SKIP);
    expect(await screen.findByText(fill(P.status.in_turn, { hz: "11.9" }))).toBeInTheDocument();
    setSlider(P.distance, "2.5");
    press(SKIP);
    expect(await screen.findByText(fill(P.status.in_turn, { hz: "18.3" }))).toBeInTheDocument();
    press(P.near);
    press(SKIP);
    expect(await screen.findByText(fill(P.status.together, { hz: "10.1" }))).toBeInTheDocument();
  }, 60_000);

  it("leaves them as far apart as they began without each other's air", async () => {
    renderWithProviders(<CandlesyncPage />);
    await scene();
    act(() => fireEvent.click(screen.getByRole("switch", { name: P.coupled })));
    press(SKIP);
    expect(await screen.findByText(fill(P.status.uncoupled, { lag: "25" }))).toBeInTheDocument();
  });

  it("burns still with one or two candles and flickers with three", async () => {
    renderWithProviders(<CandlesyncPage />);
    await scene();
    pick(P.one);
    expect(await screen.findByText(fill(P.status.flickers, { candles: "3", hz: "9.8" }))).toBeInTheDocument();
    setSlider(P.candles, "2");
    expect(await screen.findByText(P.status.two_still)).toBeInTheDocument();
    setSlider(P.candles, "1");
    expect(await screen.findByText(P.status.one_still)).toBeInTheDocument();
  });

  it("sets the check cases up: the calm flame and the leap", async () => {
    renderWithProviders(<CandlesyncPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[2]));
    expect(await screen.findByText(P.status.one_still)).toBeInTheDocument();
    act(() => fireEvent.click(buttons[5]));
    await waitFor(() => expect(sliderText(P.distance)).toMatch(/^3\.1/));
    expect(screen.getByText(fill(P.status.in_turn, { hz: "14.0" }))).toBeInTheDocument();
  }, 60_000);

  it("previews two bundles, no controls", async () => {
    renderWithProviders(<CandlesyncPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

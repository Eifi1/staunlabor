/**
 * The page on current from a lemon against a mocked engine whose answer is the
 * real engine's (`src/test/experiments.ts`): the row, the chart and the trick's
 * drawing, every equation explained; one lemon too weak for the red diode, two
 * enough, four for the white one; the torch bulb dark on any row, the resistor's
 * reading, two plates alike; the check cases' "Set it up"; and the preview.
 *
 * Read for a reader who asked for reduced motion, so that the clock stands and
 * no frame has to be waited for.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { useTried } from "./tried";
import { VoltaicPage, VoltaicPreview } from "./voltaic-page";

const V = E.voltaic;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
/** The play's line under the sliders. */
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent)
    .find(Boolean);
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
/** A choice by its name; the plates' two rows share theirs, so which of them. */
const pick = (name: string, which = 0) => act(() => fireEvent.click(screen.getAllByRole("radio", { name })[which]));
const scene = () => screen.findByRole("img", { name: V.view_scene });

beforeEach(() => {
  useTried.getState().forget();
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

describe("current from a lemon", () => {
  it("draws the lemons, the chart and the trick, every equation explained, the diode dark on one lemon", async () => {
    renderWithProviders(<VoltaicPage />);
    await scene();
    expect(screen.getByRole("img", { name: V.view_chart })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: V.view_trick })).toBeInTheDocument();
    // Six in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(13);
    expect(status()).toBe(fill(V.play.status.dark, { open: "0.91", volts: "1.7", needed: "2" }));
    expect(screen.getByText(V.model.current_numbers)).toBeInTheDocument();
    expect(screen.getByText(V.sweet.trick)).toBeInTheDocument();
  });

  it("takes two lemons for the red diode and four for the white one", async () => {
    renderWithProviders(<VoltaicPage />);
    await scene();
    press(V.play.until);
    await waitFor(() => expect(sliderText(V.play.lemons)).toMatch(/^2\b/));
    expect(status()).toBe(fill(V.play.status.lit, { current: "0.04", metal: V.metals_the.zinc }));
    pick(V.lamps.white);
    await waitFor(() => expect(status()).toBe(fill(V.play.status.dark, { open: "1.83", volts: "3.4", needed: "4" })));
    press(V.play.until);
    await waitFor(() => expect(sliderText(V.play.lemons)).toMatch(/^4\b/));
    expect(status()).toBe(fill(V.play.status.lit, { current: "0.04", metal: V.metals_the.zinc }));
  });

  it("drives 0.20 mA through the red diode with three lemons, whichever side the zinc is on", async () => {
    renderWithProviders(<VoltaicPage />);
    await scene();
    setSlider(V.play.lemons, "3");
    const lit = fill(V.play.status.lit, { current: "0.20", metal: V.metals_the.zinc });
    await waitFor(() => expect(status()).toBe(lit));
    pick(V.metals.copper, 0);
    await waitFor(() => expect(status()).toBe(V.play.status.same));
    expect(screen.getByRole("button", { name: V.play.until })).toBeDisabled();
    pick(V.metals.zinc, 1);
    await waitFor(() => expect(status()).toBe(lit));
  });

  it("leaves the torch bulb dark on twelve lemons and reads 0.34 V across the resistor on one", async () => {
    renderWithProviders(<VoltaicPage />);
    await scene();
    pick(V.lamps.resistor);
    await waitFor(() =>
      expect(status()).toBe(fill(V.play.status.resistor, { across: "0.34", current: "0.34", open: "0.91" })),
    );
    pick(V.lamps.bulb);
    setSlider(V.play.lemons, "12");
    await waitFor(() =>
      expect(status()).toBe(fill(V.play.status.bulb, { current: "0.53", needs: "500", most: "0.53", lemons: "9,841" })),
    );
    expect(screen.getByRole("button", { name: V.play.until })).toBeDisabled();
  });

  it("sets up the day at which 5.9 mg of zinc are gone", async () => {
    renderWithProviders(<VoltaicPage />);
    const view = await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[4]));
    await waitFor(() => expect(view.textContent).toContain("24.0 h: −5.89 mg Zn"));
    expect(sliderText(V.play.lemons)).toMatch(/^3\b/);
  });

  it("previews three lemons on the red diode, no controls", async () => {
    renderWithProviders(<VoltaicPreview paused />);
    expect((await scene()).textContent).toContain("0.20 mA");
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

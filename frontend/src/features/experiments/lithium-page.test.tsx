/**
 * The battery's page against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the views and every equation explained; the
 * page's charge and the time its voltage takes to its limit; more current; the
 * phone in use, and one that stops with lithium left; the check cases' "Set it
 * up"; and the preview.
 *
 * Reduced motion is asked for, so the clock waits: only what a test starts runs.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { LithiumPage, LithiumPreview } from "./lithium-page";

const L = E.lithium;
const S = L.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const says = (line: string) =>
  waitFor(() => expect(screen.getAllByRole("status").map((element) => element.textContent)).toContain(line), {
    timeout: 60_000,
  });
const scene = () => screen.findByRole("img", { name: L.view_scene });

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

describe("the battery as a rocking chair", () => {
  it("draws the views, every equation explained, and says when the voltage is at its limit", async () => {
    renderWithProviders(<LithiumPage />);
    await scene();
    for (const name of [L.view_chart, L.view_trick]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Five in the model, one in how it is computed, one in the trick, six check cases.
    expect(legends()).toHaveLength(13);
    await says(fill(S.steady, { i: "4.0", limit: "42" }));
    expect(screen.getByText(L.model.charger_numbers)).toBeInTheDocument();
  });

  it("with twice the current the voltage is at its limit after 7 minutes", async () => {
    renderWithProviders(<LithiumPage />);
    await scene();
    setSlider(L.play.current, 8);
    await says(fill(S.steady, { i: "8.0", limit: "7" }));
  });

  it("stops at once with lithium left where the draw is heavy and the resistance high", async () => {
    renderWithProviders(<LithiumPage />);
    await scene();
    setSlider(L.play.current, 8);
    setSlider(L.play.resistance, 120);
    act(() => fireEvent.click(screen.getByRole("radio", { name: L.play.modes.use })));
    await says(fill(S.low, { level: "10", i: "8.0", low: "3.0" }));
  });

  it("sets up the empty cell and the half full one, charging", async () => {
    renderWithProviders(<LithiumPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    setSlider(L.play.current, 8);
    act(() => fireEvent.click(buttons[1]));
    await says(fill(S.steady, { i: "4.0", limit: "48" }));
    expect(sliderText(L.play.current)).toMatch(/^4\.0/);
  });

  it("charges to its end, and says how full it is", { timeout: 180_000 }, async () => {
    renderWithProviders(<LithiumPage />);
    await scene();
    // The three per cent's case: the page's charge, run at once.
    act(() => fireEvent.click(screen.getAllByRole("button", { name: E.checks.set_up })[4]));
    await says(fill(S.full, { level: "99" }));
  });

  it("previews the lithium on its way, no controls", async () => {
    renderWithProviders(<LithiumPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

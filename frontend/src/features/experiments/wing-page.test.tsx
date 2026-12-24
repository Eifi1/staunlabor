/**
 * The wing's page as a reader meets it: the wing in its dust, what it carries and which air is
 * first at the rear edge, the three buttons, a wing that carries nothing, one that pushes down
 * and one a real wing could not be, the checks' settings, the preview.
 */
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { WingPage, WingPreview } from "./wing-page";

const X = E.wing;
const S = X.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const status = () => screen.getAllByRole("status").map((element) => element.textContent);
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const scene = () => screen.findByRole("img", { name: X.view_scene });
/** A figure's tile, its label and value. */
const tile = (label: string) => screen.getByText(label).closest(".\\@container")?.textContent ?? "";
const PAGE = [fill(S.carries, { kg: "68" }), fill(S.above, { ms: "14.6", cm: "44" })].join(" ");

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

describe("what carries a wing", () => {
  it("draws the wing, the chart and the three wings, every equation explained", async () => {
    renderWithProviders(<WingPage />);
    const drawing = await scene();
    expect(screen.getByRole("img", { name: X.view_chart })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_trick })).toBeInTheDocument();
    // Five in the background, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    expect(status()).toContain(PAGE);
    expect(drawing.querySelector('[data-testid="load"]')).toHaveTextContent("68 kg/m²");
    expect(drawing.querySelectorAll('[data-testid="gap"]').length).toBeGreaterThan(0);
    expect(tile(X.play.story_tile)).toContain("7");
    expect(tile(X.play.way_tile)).toContain("5.9");
  });

  it("lets a flat board carry, and a bent wing upside down, and comes back", async () => {
    renderWithProviders(<WingPage />);
    await scene();
    press(X.play.plate);
    await waitFor(() => expect(tile(X.play.carries_tile)).toContain("31"));
    expect(tile(X.play.way_tile)).toContain("1.5");
    press(X.play.turned);
    await waitFor(() => expect(tile(X.play.carries_tile)).toContain("26"));
    press(X.play.bent);
    await waitFor(() => expect(status()).toContain(PAGE));
  });

  it("carries nothing where both parts arrive together, and pushes down below that", async () => {
    renderWithProviders(<WingPage />);
    await scene();
    setSlider(X.play.angle, 0);
    setSlider(X.play.bend, 0);
    await waitFor(() => expect(status()).toContain(`${S.nothing} ${S.together}`));
    setSlider(X.play.angle, -6);
    setSlider(X.play.bend, -4);
    await waitFor(() =>
      expect(status()).toContain([fill(S.presses, { kg: "68" }), fill(S.below, { ms: "14.6", cm: "44" })].join(" ")),
    );
  });

  it("says when a real wing might have stalled", async () => {
    renderWithProviders(<WingPage />);
    await scene();
    setSlider(X.play.angle, 9.5);
    setSlider(X.play.bend, 0);
    await waitFor(() => expect(sliderText(X.play.bend)).toMatch(/^0/));
    expect(status().join(" ")).not.toContain(S.strained);
    setSlider(X.play.angle, 10);
    await waitFor(() => expect(status().join(" ")).toContain(S.strained));
  });

  it("sets up the small aeroplane's load and the wind tunnel's wing", async () => {
    renderWithProviders(<WingPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[4]));
    await waitFor(() => expect(tile(X.play.carries_tile)).toContain("70"));
    act(() => fireEvent.click(buttons[5]));
    await waitFor(() => expect(tile(X.play.cl_tile)).toContain("1.21"));
    expect(sliderText(X.play.bend)).toMatch(/^0/);
  });

  it("previews the wing, no controls", async () => {
    renderWithProviders(<WingPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});

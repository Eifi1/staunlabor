/**
 * The wedge that holds the lift, the page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the shaft,
 * the two charts, every equation explained; each way the fall ends with a setting that gives it; a check case by "Set it up"; the preview.
 *
 * The fall is read for a reader who asked for reduced motion, for whom it goes straight to its end, so no frame has to be waited for.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { LiftsafetyPage, LiftsafetyPreview } from "./liftsafety-page";

const X = E.liftsafety;
const P = X.play;
/** Hard spaces as plain ones, on both sides. */
const plain = (text: string) => text.replace(/\u00a0/g, " ");
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const scene = () => screen.findByRole("img", { name: X.view_scene });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
/** Whether the page's own line says so: the kit's tiles have status regions of their own. */
const says = (line: string, values: Record<string, string> = {}) =>
  expect(screen.getAllByRole("status").map((region) => plain(region.textContent))).toContain(plain(fill(line, values)));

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

describe("the wedge that holds the lift", () => {
  it("draws the shaft and the two charts, every equation explained", async () => {
    renderWithProviders(<LiftsafetyPage />);
    await scene();
    expect(screen.getByRole("img", { name: X.view_chart })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_trick })).toBeInTheDocument();
    // Five in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    says(P.status.ready, { drop: "10.3" });
  });

  it("holds the car after a hand's breadth or two", async () => {
    renderWithProviders(<LiftsafetyPage />);
    await scene();
    press(P.cut);
    says(P.status.stopped, { cm: "36.6", s: "0.45" });
  });

  it("lets it fall with a wedge too steep, and with an oily rail", async () => {
    renderWithProviders(<LiftsafetyPage />);
    await scene();
    press(P.places.steep);
    expect(sliderText(P.angle_deg)).toMatch(/^15/);
    says(P.status.ready, { drop: "10.3" });
    press(P.cut);
    says(P.status.bottom_slip, { v: "7.03" });
    press(P.places.oily);
    press(P.cut);
    says(P.status.bottom_slip, { v: "6.70" });
  });

  it("tells a weak spring and a wedge held by the governor's rope apart", async () => {
    renderWithProviders(<LiftsafetyPage />);
    await scene();
    setSlider(P.spring_kn, 20);
    press(P.cut);
    says(P.status.bottom_weak, { v: "2.81" });
    press(P.places.start);
    setSlider(P.angle_deg, 11.4);
    press(P.cut);
    says(P.status.stopped_helped, { cm: "33.2", s: "0.43" });
  });

  it("sets up the check case with the steep wedge", async () => {
    renderWithProviders(<LiftsafetyPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[2]));
    expect(sliderText(P.angle_deg)).toMatch(/^15/);
  });

  it("previews the fall, no controls", async () => {
    renderWithProviders(<LiftsafetyPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

/**
 * The roast that goes on cooking, the page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the
 * roast, its course and the trick's drawing, every equation explained; the status at the oven's door and at the middle's peak; the
 * ovens' buttons; the heaviest and the slowest roast; "Set it up"; the preview.
 *
 * The page is read for a reader who asked for reduced motion, for whom taking the roast out goes straight to the middle's peak, so no
 * frame has to be waited for.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { RoastPage, RoastPreview } from "./roast-page";

const X = E.roast;
const P = X.play;
/** Hard spaces as plain ones, on both sides. */
const plain = (text: string) => text.replace(/\u00a0/g, " ");
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const scene = () => screen.findByRole("img", { name: X.view_scene });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
/** Whether the page's own line says so: the kit's tiles have status regions of their own. */
const says = (line: string, values: Record<string, string>) =>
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

describe("the roast that goes on cooking", () => {
  it("draws the roast, its course and the trick, every equation explained, just out of the oven", async () => {
    renderWithProviders(<RoastPage />);
    await scene();
    expect(screen.getByRole("img", { name: X.view_chart })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_trick })).toBeInTheDocument();
    // Four in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    says(P.status.door, { middle: "50.0", hottest: "79.0" });
  });

  it("climbs by twelve degrees on the table, and starts again at the door from another oven", async () => {
    renderWithProviders(<RoastPage />);
    await scene();
    press(P.take_out);
    says(P.status.peak, { min: "48", middle: "61.9", rise: "11.9" });
    press(P.ovens.gentle);
    expect(sliderText(P.oven_c)).toMatch(/^120\b/);
    press(P.take_out);
    says(P.status.peak, { min: "43", middle: "55.9", rise: "5.9" });
    press(P.put_in);
    expect(screen.getAllByRole("status").some((region) => /^Just out/.test(region.textContent))).toBe(true);
  });

  it("takes longer and rises hardly less with three kilograms", async () => {
    renderWithProviders(<RoastPage />);
    await scene();
    setSlider(P.mass_kg, 3);
    press(P.take_out);
    says(P.status.peak, { min: "74", middle: "61.7", rise: "11.7" });
  });

  it("sets up the measured roast from the hot oven", async () => {
    renderWithProviders(<RoastPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[4]));
    expect(sliderText(P.oven_c)).toMatch(/^218\b/);
    expect(sliderText(P.pull_c)).toMatch(/^60\b/);
    press(P.take_out);
    // Out at the first step past 60 °C, at 60.03 °C: 70.56 °C at the peak, 10.53 °C more.
    says(P.status.peak, { min: "16", middle: "70.6", rise: "10.5" });
  });

  it("previews the rest, no controls", async () => {
    renderWithProviders(<RoastPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

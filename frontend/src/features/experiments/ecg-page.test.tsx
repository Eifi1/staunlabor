/**
 * The page of one heart in three views against a mocked engine whose defaults are the real engine's
 * (`src/test/experiments.ts`): the views, every equation explained; the lead along the arrow, the one across it, the one
 * upside down; the cables swapped, seen and unseen; the moment moved by hand; the check cases' "Set it up"; the run; and
 * the preview.
 *
 * But for the run the page is read for a reader who asked for reduced motion, for whom the beat stands at its highest.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { EcgPage, EcgPreview } from "./ecg-page";
import { useTried } from "./tried";

const G = E.ecg;
const STATUS = G.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const scene = () => screen.findByRole("img", { name: G.view_scene });
/** One of the page's status lines says it (the notice that nobody has checked it is one too). */
const says = (line: string) =>
  waitFor(() => expect(screen.getAllByRole("status").map((status) => status.textContent)).toContain(line));
/** How long a lead's shadow is drawn, in the drawing's units. */
const shadow = (lead: string) => {
  const line = screen.getByTestId(`shadow-${lead}`);
  const at = (name: string) => Number(line.getAttribute(name));
  return Math.hypot(at("x2") - at("x1"), at("y2") - at("y1"));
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

describe("one heart in three views", () => {
  it("draws the arrow, the three curves and the trick, every equation explained", async () => {
    renderWithProviders(<EcgPage />);
    await scene();
    for (const name of [G.view_chart, G.view_trick]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Four in the background, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    await says(fill(STATUS.up, { axis: "60°", lead: "II" }));
    expect(shadow("II")).toBeGreaterThan(shadow("III"));
    expect(shadow("III")).toBeGreaterThan(shadow("I"));
  });

  it("names the lead across the arrow, and the one it runs against", async () => {
    renderWithProviders(<EcgPage />);
    await scene();
    setSlider(G.play.axis, "90");
    await says(fill(STATUS.across, { axis: "90°", lead: "I" }));
    setSlider(G.play.axis, "180");
    await says(fill(STATUS.down, { axis: "180°", lead: "I" }));
  });

  it("reads another direction off swapped cables, but not at every one", async () => {
    renderWithProviders(<EcgPage />);
    await scene();
    pick(G.play.cables_arms);
    await says(fill(STATUS.wrong, { read: "120°", axis: "60°" }));
    // The cable of the right arm hangs on the left one.
    expect(screen.getByTestId("cable-R").getAttribute("data-limb")).toBe("1");
    setSlider(G.play.axis, "90");
    await says(fill(STATUS.same, { axis: "90°" }));
  });

  it("shows the moment asked for, and stands still there", async () => {
    renderWithProviders(<EcgPage />);
    await scene();
    expect(screen.getByTestId("heart-arrow")).toBeInTheDocument();
    setSlider(G.play.moment, "900");
    // Between two beats the arrow is gone.
    await waitFor(() => expect(screen.queryByTestId("heart-arrow")).not.toBeInTheDocument());
    expect(sliderText(G.play.moment)).toMatch(/^900/);
  });

  it("sets up the check cases: two curves for one direction, and the arms swapped", async () => {
    renderWithProviders(<EcgPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    await waitFor(() => expect(sliderText(G.play.axis)).toMatch(/25/));
    act(() => fireEvent.click(buttons[4]));
    await says(fill(STATUS.wrong, { read: "120°", axis: "60°" }));
  });

  it("beats where motion is welcome", async () => {
    reduceMotion(false);
    renderWithProviders(<EcgPage />);
    await scene();
    const before = sliderText(G.play.moment);
    await waitFor(() => expect(sliderText(G.play.moment)).not.toBe(before), { timeout: 60_000 });
  }, 180_000);

  it("previews the heart, no controls", async () => {
    renderWithProviders(<EcgPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

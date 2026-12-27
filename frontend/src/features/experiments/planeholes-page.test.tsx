/**
 * The holes' page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the drawings, every
 * equation explained; the first fleet and its armour; Wald's example; an engine no plane survives; the lost planes' hits;
 * a check case's "Set it up"; a new fleet started and paused; the preview.
 *
 * Read for a reader who asked for reduced motion, so nothing flies until it is started.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { PlaneholesPage, PlaneholesPreview } from "./planeholes-page";

const X = E.planeholes;
const P = X.play;
const fill = (text: string, values: Record<string, string>) =>
  Object.entries(values).reduce((filled, [key, value]) => filled.replace(`{{${key}}}`, value), text);
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const scene = () => screen.findByRole("img", { name: X.view_scene });
/** The page's own line; the kit's tiles keep an empty live region beside it. */
const status = () => screen.getAllByRole("status").find((element) => element.textContent !== "")!;
/** The first fleet, seed 2: 56 and 109 holes in 35 and 45 square feet. */
const FIRST = fill(P.status.back, { back: "336", sent: "400", engines: "17", fuselage: "26" });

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

describe("the holes one does not see", () => {
  it("draws the plane and both charts, every equation explained, the first fleet flown", async () => {
    renderWithProviders(<PlaneholesPage />);
    await scene();
    expect(screen.getByRole("img", { name: X.view_reckon })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_trick })).toBeInTheDocument();
    // Two in the model, one in how it is computed, one in the trick, six check cases.
    expect(legends()).toHaveLength(10);
    expect(status()).toHaveTextContent(FIRST);
    expect(screen.getByText(fill(P.back_of, { back: "336", sent: "400" }))).toBeInTheDocument();
  });

  it("brings more home from the same shots with the engines armoured", async () => {
    renderWithProviders(<PlaneholesPage />);
    await scene();
    pick(X.parts.engines);
    expect(status()).toHaveTextContent(fill(P.status.armoured, { bare: "336" }));
    expect(screen.getByText(fill(P.back_of, { back: "353", sent: "400" }))).toBeInTheDocument();
  });

  it("reckons Wald's example, without sliders", async () => {
    renderWithProviders(<PlaneholesPage />);
    await scene();
    pick(P.source_wald);
    expect(status()).toHaveTextContent(fill(P.status.wald, { engines: "39", fuselage: "6" }));
    expect(screen.getByText(fill(P.back_of, { back: "359", sent: "400" }))).toBeInTheDocument();
    expect(screen.getByText(P.wald_note)).toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });

  it("shows no hole in engines that no plane survives, and the lost planes' hits when asked", async () => {
    renderWithProviders(<PlaneholesPage />);
    await scene();
    setSlider(P.down_engines, "100");
    expect(screen.getByText(fill(X.reckon.holes, { count: "0", density: "0" }))).toBeInTheDocument();
    expect(screen.queryByText(P.lost_dot)).not.toBeInTheDocument();
    pick(P.show_all);
    expect(screen.getByText(P.lost_dot)).toBeInTheDocument();
  });

  it("sends out a new fleet when asked, and holds it", async () => {
    renderWithProviders(<PlaneholesPage />);
    await scene();
    press("Start");
    expect(status()).toHaveTextContent(P.status.running);
    press("Pause");
    expect(status()).not.toHaveTextContent(P.status.running);
  });

  it("sets a check case up: the engines armoured", async () => {
    renderWithProviders(<PlaneholesPage />);
    await scene();
    setSlider(P.planes, "100");
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[5]));
    expect(sliderText(P.planes)).toMatch(/^400/);
    expect(status()).toHaveTextContent(fill(P.status.armoured, { bare: "336" }));
  });

  it("previews the plane, no controls", async () => {
    renderWithProviders(<PlaneholesPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

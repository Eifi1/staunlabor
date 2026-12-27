/**
 * The page of the gas that turns liquid against a mocked engine whose defaults are the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; the cool gas squeezed until it is liquid, warmed until
 * the drop has gone; the warm gas squeezed without one; the check cases' "Set it up"; the restart; and the preview.
 *
 * Read for a reader who asked for reduced motion, so the atoms stand still until the button moves them on.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { CondensingPage, CondensingPreview } from "./condensing-page";

const X = E.condensing;
const P = X.play;
const press = (name: string | RegExp) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const scene = () => screen.findByRole("img", { name: X.view_scene });
/** The button that goes on by a twentieth of a nanosecond, 2400 steps. */
const SKIP = /^\+0\.05\s*ns$/;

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

describe("the gas that turns liquid", () => {
  it("draws the box and both charts, every equation explained, a gas in the widest box", async () => {
    renderWithProviders(<CondensingPage />);
    await scene();
    for (const name of [X.view_chart, X.view_vdw]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Three in the model, one in how it is computed, two in the trick, six check cases.
    expect(legends()).toHaveLength(12);
    expect(await screen.findByText(P.status.gas)).toBeInTheDocument();
    expect(sliderText(P.width)).toMatch(/^7\.5/);
    expect(sliderText(P.kelvin)).toMatch(/^120/);
  }, 60_000);

  it("turns liquid as the cool box is squeezed, and is a gas again once it is warm", async () => {
    renderWithProviders(<CondensingPage />);
    await scene();
    setSlider(P.width, "3.2");
    for (let k = 0; k < 4; k++) press(SKIP);
    expect(await screen.findByText(P.status.drop)).toBeInTheDocument();
    pick(P.warm);
    // The atoms have not moved yet: still a drop, too warm to last.
    expect(await screen.findByText(P.status.dissolving)).toBeInTheDocument();
    press(SKIP);
    expect(await screen.findByText(P.status.warm)).toBeInTheDocument();
  }, 180_000);

  it("only grows denser as the warm box is squeezed", async () => {
    renderWithProviders(<CondensingPage />);
    await scene();
    pick(P.warm);
    expect(sliderText(P.kelvin)).toMatch(/^180/);
    setSlider(P.width, "3.2");
    for (let k = 0; k < 3; k++) {
      press(SKIP);
      expect(screen.getByText(P.status.warm)).toBeInTheDocument();
    }
  }, 180_000);

  it("sets the check cases' boxes up, and opens the box again at a restart", async () => {
    renderWithProviders(<CondensingPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    // Three cases are the box's; van der Waals' three have nothing to set.
    expect(buttons).toHaveLength(3);
    act(() => fireEvent.click(buttons[0]));
    expect(sliderText(P.width)).toMatch(/^3\.6/);
    expect(screen.getByRole("radio", { name: P.warm })).toBeChecked();
    expect(await screen.findByText(P.status.warm)).toBeInTheDocument();
    press(PLAY.restart);
    expect(sliderText(P.width)).toMatch(/^7\.5/);
    expect(sliderText(P.kelvin)).toMatch(/^180/);
  }, 60_000);

  it("previews the box, no controls", async () => {
    renderWithProviders(<CondensingPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

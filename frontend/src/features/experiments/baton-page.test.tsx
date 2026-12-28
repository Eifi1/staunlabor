/**
 * The thrown baton, the page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the flight, the view
 * from the ball and the trick's chart, every equation explained; every line of the status before and after a throw with a setting that
 * gives it; the mark that moves without a new throw; a check case by "Set it up"; the preview.
 *
 * The throw is read for a reader who asked for reduced motion, for whom it goes straight to its end, so no frame has to be waited for.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { BatonPage, BatonPreview } from "./baton-page";

const X = E.baton;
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

describe("the thrown baton", () => {
  it("draws the flight, the view from the ball and the trick, every equation explained", async () => {
    renderWithProviders(<BatonPage />);
    await scene();
    expect(screen.getByRole("img", { name: X.view_riding })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_trick })).toBeInTheDocument();
    // Four in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    says(P.status.ready, { off: "12.6" });
  });

  it("throws, and the mark in the middle circles the ball until it is moved to the centre of mass", async () => {
    renderWithProviders(<BatonPage />);
    await scene();
    press(P.throw);
    const flown = { t: "1.02", turns: "2.04" };
    says(P.status.done, { ...flown, off: "12.6" });
    // Only the mark moves: the flight stands.
    press(P.places.balance);
    expect(sliderText(P.mark_m)).toMatch(/^22\.4\b/);
    says(P.status.done_on, flown);
    press(P.places.tip);
    says(P.status.done, { ...flown, off: "47.6" });
  });

  it("takes a new stick as not thrown yet, and finds the middle with equal ends", async () => {
    renderWithProviders(<BatonPage />);
    await scene();
    press(P.throw);
    setSlider(P.ball_kg, 30);
    says(P.status.ready_on);
    setSlider(P.ball_kg, 300);
    says(P.status.ready, { off: "22.0" });
  });

  it("says that nothing gives the point away without turning", async () => {
    renderWithProviders(<BatonPage />);
    await scene();
    setSlider(P.turns_s, 0);
    press(P.throw);
    says(P.status.done_still, { t: "1.02" });
  });

  it("takes the mark along on a shorter stick", async () => {
    renderWithProviders(<BatonPage />);
    await scene();
    press(P.places.tip);
    setSlider(P.length_m, 40);
    expect(sliderText(P.mark_m)).toMatch(/^40(\.0)?\b/);
  });

  it("sets up the two weights on a massless rod", async () => {
    renderWithProviders(<BatonPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    says(P.status.ready_on);
    expect(sliderText(P.length_m)).toMatch(/^80\b/);
    expect(sliderText(P.rod_kg)).toMatch(/^0\b/);
  });

  it("previews the throw, no controls", async () => {
    renderWithProviders(<BatonPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

/**
 * Half of it stays in the rubbing, the page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the
 * discs, the two charts, every equation explained; every line of the status with a setting that gives it; the three starts' buttons; a
 * check case by "Set it up"; the run in slow motion, begun and paused; the preview.
 *
 * The pressing is mostly read for a reader who asked for reduced motion, for whom it goes straight to its end, so no frame has to be
 * waited for.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { SpinupPage, SpinupPreview } from "./spinup-page";

const X = E.spinup;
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

function motion(reduced: boolean) {
  // jsdom has no matchMedia; here it answers as the browser of a reader who did or did not ask for reduced motion.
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
  mockExperiments();
  motion(true);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("half of it stays in the rubbing", () => {
  it("draws the discs, the speeds and the trick, every equation explained, and waits", async () => {
    renderWithProviders(<SpinupPage />);
    await scene();
    expect(screen.getByRole("img", { name: X.view_speed })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_power })).toBeInTheDocument();
    // Six in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(14);
    says(P.status.ready_still, { n1: "600" });
  });

  it("presses the discs together, and half the energy is heat, however hard", async () => {
    renderWithProviders(<SpinupPage />);
    await scene();
    press(P.press);
    says(P.status.done, { time: "1.41", n: "300", share: "50.0", heat: "22.2" });
    setSlider(P.press_n, 40);
    says(P.status.ready_still, { n1: "600" });
    press(P.press);
    says(P.status.done, { time: "0.71", n: "300", share: "50.0", heat: "22.2" });
  });

  it("loses less if the second disc turns along, and all if it turns against", async () => {
    renderWithProviders(<SpinupPage />);
    await scene();
    press(P.starts.along);
    says(P.status.ready, { n1: "600", n2: "300" });
    press(P.press);
    says(P.status.done, { time: "0.71", n: "450", share: "10.0", heat: "5.6" });
    press(P.starts.against);
    press(P.press);
    says(P.status.stopped, { time: "2.83", heat: "88.8" });
    press(P.starts.still);
    says(P.status.ready_still, { n1: "600" });
  });

  it("says that equal speeds change nothing", async () => {
    renderWithProviders(<SpinupPage />);
    await scene();
    setSlider(P.second_rpm, 600);
    says(P.status.same, { n: "600" });
    press(P.press);
    says(P.status.same, { n: "600" });
  });

  it("sets up the textbook's two flywheels", async () => {
    renderWithProviders(<SpinupPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    expect(sliderText(P.second_kg)).toMatch(/^6(\.0)?\b/);
    press(P.press);
    says(P.status.done, { time: "2.12", n: "150", share: "75.0", heat: "33.3" });
  });

  it("begins apart when it moves", async () => {
    motion(false);
    renderWithProviders(<SpinupPage />);
    await scene();
    press(P.press);
    says(P.status.apart);
  });

  it("previews the discs, no controls", async () => {
    renderWithProviders(<SpinupPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

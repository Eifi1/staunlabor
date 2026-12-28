/**
 * Throttle in the air, the page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the jump, the
 * machine near to and the trick's chart, every equation explained; the status lines before a jump and at the landing with settings that
 * give them; an action in mid-flight; a check case by "Set it up"; the preview.
 *
 * Most jumps are read for a reader who asked for reduced motion, for whom they go straight to the landing, so no frame has to be waited for.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { MotojumpPage, MotojumpPreview } from "./motojump-page";

const X = E.motojump;
const P = X.play;
/** Hard spaces as plain ones, on both sides. */
const plain = (text: string) => text.replace(/\u00a0/g, " ");
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const scene = () => screen.findByRole("img", { name: X.view_scene });
const button = (name: string) => screen.getByRole("button", { name });
const press = (name: string) => act(() => fireEvent.click(button(name)));
const lines = () => screen.getAllByRole("status").map((region) => plain(region.textContent));
/** Whether the page's own line says so: the kit's tiles have status regions of their own. */
const says = (line: string, values: Record<string, string> = {}) =>
  expect(lines()).toContain(plain(fill(line, values)));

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

describe("throttle in the air", () => {
  it("draws the jump, the machine near to and the trick, every equation explained", async () => {
    renderWithProviders(<MotojumpPage />);
    await scene();
    expect(screen.getByRole("img", { name: X.view_close })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_trick })).toBeInTheDocument();
    // Two in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(10);
    says(P.status.ready_none, { ramp: "25" });
  });

  it("lands on the front wheel untouched, on the rear one with throttle early, along the slope with it in time", async () => {
    renderWithProviders(<MotojumpPage />);
    await scene();
    press(P.leap);
    says(P.status.front, { t: "1.29", pitch: "−33.2", off: "13.2" });
    press(P.actions.throttle);
    says(P.status.ready_throttle, { ramp: "25", at: "0.30" });
    expect(button(P.actions.throttle)).toHaveAttribute("aria-pressed", "true");
    press(P.leap);
    says(P.status.rear, { t: "1.29", pitch: "−4.1", off: "15.9" });
    setSlider(P.at_s, 0.8);
    press(P.leap);
    says(P.status.along, { t: "1.29", pitch: "−19.6" });
  });

  it("drops the nose with the brake", async () => {
    renderWithProviders(<MotojumpPage />);
    await scene();
    press(P.actions.brake);
    says(P.status.ready_brake, { ramp: "25", at: "0.30" });
    press(P.leap);
    says(P.status.front, { t: "1.29", pitch: "−61.4", off: "41.4" });
  });

  it("says that a moment after the landing changes nothing", async () => {
    renderWithProviders(<MotojumpPage />);
    await scene();
    press(P.actions.throttle);
    setSlider(P.at_s, 2);
    says(P.status.ready_late, { ramp: "25", at: "2.00" });
    press(P.leap);
    says(P.status.front, { t: "1.29", pitch: "−33.2", off: "13.2" });
  });

  it("opens the throttle in mid-flight at the moment of the press", async () => {
    // A reader who did not ask for reduced motion: the jump runs.
    vi.unstubAllGlobals();
    renderWithProviders(<MotojumpPage />);
    await scene();
    press(P.leap);
    press(P.actions.throttle);
    // Still in the air: no line from before a jump, and the moment is no longer the one set at first.
    expect(lines()).not.toContain(plain(fill(P.status.ready_none, { ramp: "25" })));
    expect(lines().some((line) => line.startsWith("Still on the ramp"))).toBe(false);
    expect(sliderText(P.at_s)).toMatch(/^0\.[01]\d?\b/);
    expect(button(P.actions.throttle)).toHaveAttribute("aria-pressed", "true");
  });

  it("sets up the study's car, past the sliders' ends", async () => {
    renderWithProviders(<MotojumpPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[2]));
    says(P.status.ready_throttle, { ramp: "25", at: "0.00" });
    press(P.leap);
    says(P.status.rear, { t: "1.29", pitch: "36.8", off: "56.8" });
  });

  it("previews the jump, no controls", async () => {
    renderWithProviders(<MotojumpPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

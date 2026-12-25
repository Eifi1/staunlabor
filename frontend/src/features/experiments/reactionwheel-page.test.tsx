/**
 * The page of the telescope that turns by turning a wheel against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; a quarter turn to its end; a wheel at its limit
 * that turns the telescope one way only; a star held, lost and, with the magnetic rods, held on; the check cases'
 * "Set it up"; and the preview.
 *
 * Read for a reader who asked for reduced motion, so time passes only by the button.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { ReactionwheelPage, ReactionwheelPreview } from "./reactionwheel-page";

const X = E.reactionwheel;
const S = X.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent)
    .join(" ");
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
/** Types `value` into a slider's number, whose name carries its unit. */
const typeIn = (name: string, value: string) => {
  const box = screen.getByRole("textbox", { name });
  act(() => fireEvent.change(box, { target: { value } }));
  act(() => fireEvent.blur(box));
};
const scene = () => screen.findByRole("img", { name: X.view_scene });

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

describe("the telescope that turns by turning a wheel", () => {
  it("draws telescope, course and torques, every equation explained", async () => {
    renderWithProviders(<ReactionwheelPage />);
    await scene();
    for (const name of [X.view_course, X.view_torques]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Four in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    expect(status()).toContain(fill(S.turning, { minutes: "0.0", angle: "0.0", rpm: "0" }));
  });

  it("turns a quarter in 14.1 minutes and stands still again", async () => {
    renderWithProviders(<ReactionwheelPage />);
    await scene();
    press(X.play.to_end);
    expect(status()).toContain(fill(S.done, { angle: "90.0", minutes: "14.1", turns: "25,854" }));
    expect(screen.getByRole("button", { name: X.play.to_end })).toBeDisabled();
    typeIn(`${X.play.torque} (N·m)`, "0.2");
    press(X.play.to_end);
    expect(status()).toContain(fill(S.done, { angle: "90.0", minutes: "27.5", turns: "25,854" }));
  });

  it("with the wheel at its limit turns one way only", async () => {
    renderWithProviders(<ReactionwheelPage />);
    await scene();
    typeIn(`${X.play.start} (${X.play.rpm_unit})`, "3000");
    typeIn(`${X.play.angle} (°)`, "-90");
    expect(status()).toContain(fill(S.blocked, { most: "3,000" }));
    expect(screen.getByRole("button", { name: X.play.to_end })).toBeDisabled();
    typeIn(`${X.play.angle} (°)`, "90");
    press(X.play.to_end);
    expect(status()).toContain(fill(S.done_spinning, { angle: "90.0", minutes: "13.8", turns: "25,854" }));
    typeIn(`${X.play.angle} (°)`, "0");
    expect(status()).toContain(S.still);
  });

  it("holds a star until the wheel is full, and on with the magnetic rods", async () => {
    renderWithProviders(<ReactionwheelPage />);
    await scene();
    pick(X.play.scene_hold);
    expect(status()).toContain(fill(S.loading, { minutes: "0.0", rpm: "0" }));
    press(X.play.to_end);
    expect(status()).toContain(fill(S.lost, { minutes: "17.4", most: "3,000", angle: "90.0" }));
    act(() => fireEvent.click(screen.getByRole("switch", { name: new RegExp(X.play.rods) })));
    // The rods find the wheel as it was: full.
    expect(status()).toContain(fill(S.unloading, { minutes: "0.0", rpm: "3,000" }));
    press(X.play.to_end);
    expect(status()).toContain(S.empty);
  });

  it("sets up the gentle turn and the wheel the rods empty", async () => {
    renderWithProviders(<ReactionwheelPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    expect(sliderText(X.play.torque)).toMatch(/^0\.20\b/);
    act(() => fireEvent.click(buttons[5]));
    expect(sliderText(X.play.start)).toMatch(/^3,?000\b/);
    expect(status()).toContain(fill(S.unloading, { minutes: "0.0", rpm: "3,000" }));
  });

  it("previews the telescope, no controls", async () => {
    renderWithProviders(<ReactionwheelPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

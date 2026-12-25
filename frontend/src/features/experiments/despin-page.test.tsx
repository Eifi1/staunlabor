/**
 * The page of the two weights that stop a satellite against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; cords too short, the ones that fit, whatever the
 * spin, and cords too long; the check cases' "Set it up"; and the preview.
 *
 * Read for a reader who asked for reduced motion, so time passes only by the button.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { DespinPage, DespinPreview } from "./despin-page";

const X = E.despin;
const S = X.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent)
    .join(" ");
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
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

describe("the two weights that stop a satellite", () => {
  it("draws satellite, spin and cords, every equation explained", async () => {
    renderWithProviders(<DespinPage />);
    await scene();
    for (const name of [X.view_spin, X.view_cords]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Three in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(10);
    expect(status()).toContain(fill(S.wound, { now: "60.0" }));
  });

  it("goes on turning at 15.0 rpm with 3 m of cord", async () => {
    renderWithProviders(<DespinPage />);
    await scene();
    press(X.play.to_end);
    expect(status()).toContain(fill(S.onward, { left: "15.0" }));
    expect(screen.getByRole("button", { name: X.play.to_end })).toBeDisabled();
  });

  it("stands still with the cords that fit, at twice the spin too", async () => {
    renderWithProviders(<DespinPage />);
    await scene();
    press(X.play.set_stop);
    expect(sliderText(X.play.cord)).toMatch(/^4\.00\b/);
    expect(screen.getByRole("button", { name: X.play.set_stop })).toBeDisabled();
    press(X.play.to_end);
    expect(status()).toContain(S.still);
    typeIn(`${X.play.spin} (${X.play.rpm_unit})`, "120");
    expect(status()).toContain(fill(S.wound, { now: "120.0" }));
    press(X.play.to_end);
    expect(status()).toContain(S.still);
  });

  it("turns backwards with cords that are too long", async () => {
    renderWithProviders(<DespinPage />);
    await scene();
    typeIn(`${X.play.cord} (m)`, "5");
    press(X.play.to_end);
    expect(status()).toContain(fill(S.backwards, { left: "12.0" }));
  });

  it("sets up S-30 and Dawn", async () => {
    renderWithProviders(<DespinPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[2]));
    press(X.play.to_end);
    expect(status()).toContain(fill(S.onward, { left: "100.8" }));
    act(() => fireEvent.click(buttons[4]));
    expect(sliderText(X.play.cord)).toMatch(/^12\.15\b/);
    press(X.play.to_end);
    expect(status()).toContain(fill(S.backwards, { left: "3.0" }));
  });

  it("previews the satellite, no controls", async () => {
    renderWithProviders(<DespinPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

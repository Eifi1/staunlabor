/**
 * The page of the lander that brakes until its tank is empty against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; the plan lit at once, at the last moment, a second
 * late and never; the engine's switch by hand; the check cases' "Set it up"; and the preview.
 *
 * Read for a reader who asked for reduced motion, so a planned flight started by its button is over at once.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { MoonlandingPage, MoonlandingPreview } from "./moonlanding-page";

const X = E.moonlanding;
const S = X.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent)
    .join(" ");
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
/** Types `value` into a slider's number. */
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

describe("the lander that brakes until its tank is empty", () => {
  it("draws the lander and both charts, every equation explained, waiting at its start", async () => {
    renderWithProviders(<MoonlandingPage />);
    await scene();
    for (const label of [X.view_chart, X.view_cost]) expect(screen.getByLabelText(label)).toBeInTheDocument();
    // Four in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    expect(status()).toContain(fill(S.fall, { at: "100.0" }));
  });

  it("lands at the last moment on 62 kg, crashes a second later and runs dry when lit at once", async () => {
    renderWithProviders(<MoonlandingPage />);
    await scene();
    press(X.play.last_moment);
    expect(sliderText(X.play.ignition)).toMatch(/^43\.4\b/);
    expect(status()).toContain(`${fill(S.landed, { v: "1.0", t: "13.1", kg: "62" })} ${S.sparing}`);
    press(X.play.second_late);
    expect(status()).toContain(fill(S.crash_late, { v: "15.4" }));
    press(X.play.at_once);
    expect(status()).toContain(fill(S.crash_dry, { v: "12.6" }));
  });

  it("says when nothing helps, and offers no last moment then", async () => {
    renderWithProviders(<MoonlandingPage />);
    await scene();
    typeIn(`${X.play.height} (m)`, "10");
    typeIn(`${X.play.start_speed} (m/s)`, "20");
    expect(screen.getByRole("button", { name: X.play.last_moment })).toBeDisabled();
    press(X.play.at_once);
    expect(status()).toContain(`${fill(S.crash_late, { v: "17.7" })} ${S.hopeless}`);
  });

  it("says how the legs still hold where no brake gets down to 1 m/s", async () => {
    renderWithProviders(<MoonlandingPage />);
    await scene();
    typeIn(`${X.play.height} (m)`, "35");
    typeIn(`${X.play.start_speed} (m/s)`, "17");
    typeIn(`${X.play.fuel} (kg)`, "50");
    press(X.play.at_once);
    expect(status()).toContain(`${fill(S.crash_dry, { v: "3.6" })} ${fill(S.gentlest, { at: "32.4", v: "1.6" })}`);
    typeIn(`${X.play.height} (m)`, "10");
    typeIn(`${X.play.start_speed} (m/s)`, "9.5");
    typeIn(`${X.play.fuel} (kg)`, "400");
    press(X.play.at_once);
    expect(status()).toContain(fill(S.landed, { v: "2.3", t: "1.7", kg: "25" }));
  });

  it("sets up the engine that is never lit and the 32 seconds in reserve", async () => {
    renderWithProviders(<MoonlandingPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    expect(status()).toContain(`${fill(S.crash_unlit, { v: "22.6" })} ${S.try}`);
    act(() => fireEvent.click(buttons[1]));
    expect(status()).toContain(fill(S.landed, { v: "1.0", t: "32.0", kg: "128" }));
  });

  it("is flown by hand: the engine's button starts the flight and turns the engine off again", async () => {
    renderWithProviders(<MoonlandingPage />);
    await scene();
    act(() => fireEvent.click(screen.getByRole("radio", { name: X.play.hand })));
    expect(status()).toContain(S.off);
    expect(screen.queryByRole("slider", { name: X.play.ignition })).not.toBeInTheDocument();
    press(X.play.engine_on);
    expect(status()).toContain(S.full);
    press(X.play.engine_off);
    expect(status()).toContain(S.off);
  });

  it("previews the landing, no controls", async () => {
    renderWithProviders(<MoonlandingPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

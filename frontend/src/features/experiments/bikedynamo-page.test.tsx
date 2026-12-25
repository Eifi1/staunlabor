/**
 * The page of the light from the wheel against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; the lamp at 15 and at 30 km/h; the coil taken
 * away; the rear lamp left alone; a wheel at rest and a lamp bridged; the check cases' "Set it up"; and the preview.
 *
 * Read for a reader who asked for reduced motion: the magnets stand, every number is there at once.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { BikedynamoPage, BikedynamoPreview } from "./bikedynamo-page";

const X = E.bikedynamo;
const S = X.play.status;
const filled = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent)
    .join(" ");
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
/** Types `value` into a slider's number. */
const typeIn = (name: string, value: string) => {
  const box = screen.getByRole("textbox", { name });
  act(() => fireEvent.change(box, { target: { value } }));
  act(() => fireEvent.blur(box));
};
const scene = () => screen.findByRole("img", { name: X.view_scene });

beforeEach(() => {
  mockExperiments();
  // jsdom has no matchMedia; here it answers as the browser of a reader who asked for reduced motion.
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

describe("the light from the wheel", () => {
  it("draws the hub, the chart and the trick, every equation explained, 6.0 V at 15 km/h", async () => {
    renderWithProviders(<BikedynamoPage />);
    await scene();
    for (const name of [X.view_chart, X.view_trick]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Three in the model, three in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    expect(status()).toContain(filled(S.limited, { u: "6.0", limit: "7.7" }));
    expect(status()).not.toContain(S.much);
  });

  it("has 7.1 V at twice the speed, and 19.6 V if the coil did not oppose the current", async () => {
    renderWithProviders(<BikedynamoPage />);
    await scene();
    typeIn(`${X.play.speed} (km/h)`, "30");
    expect(status()).toContain(filled(S.limited, { u: "7.1", limit: "7.7" }));
    typeIn(`${X.play.coil} (mH)`, "0");
    expect(status()).toContain(filled(S.free, { u: "19.6" }));
    expect(status()).toContain(S.much);
  });

  it("gives the rear lamp left alone twice its volts", async () => {
    renderWithProviders(<BikedynamoPage />);
    await scene();
    pick(X.play.lamps_rear);
    expect(sliderText(X.play.load)).toMatch(/^60\b/);
    expect(status()).toContain(filled(S.limited, { u: "12.3", limit: "25.5" }));
    expect(status()).toContain(S.much);
  });

  it("says why there is no light: the wheel stands, or the lamp is bridged", async () => {
    renderWithProviders(<BikedynamoPage />);
    await scene();
    typeIn(`${X.play.load} (Ω)`, "0");
    expect(status()).toContain(filled(S.shorted, { i: "0.69" }));
    typeIn(`${X.play.speed} (km/h)`, "0");
    expect(status()).toContain(S.still);
  });

  it("sets up the short circuit and the measured headlamp", async () => {
    renderWithProviders(<BikedynamoPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    expect(status()).toContain(filled(S.shorted, { i: "0.72" }));
    act(() => fireEvent.click(buttons[2]));
    expect(status()).toContain(filled(S.limited, { u: "10.1", limit: "13.9" }));
  });

  it("previews the ride, no controls", async () => {
    renderWithProviders(<BikedynamoPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

/**
 * The spark in the nerve's page against a mocked engine whose answer is the
 * real engine's (`src/test/experiments.ts`): the fibre, the trace and the
 * trick's drawing, every equation explained; the touch fibre ready at 40 mV
 * over its threshold of 18.4 mV; its pulse at the electrode after 0.96 ms,
 * 66.2 m/s and a metre in 15.1 ms; a stimulus under the threshold starting
 * nothing; a second stimulus half a millisecond after the first starting no
 * second pulse; the squid's fibre at the press of a button, its threshold
 * 18.0 mV; the pain fibre's "Set it up"; and the preview.
 *
 * The twin waits for its first action; once it runs, its milliseconds go at
 * the chosen pace, the fastest four a second, so the tests read the status at
 * the start or soon after.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { NervePage, NervePreview } from "./nerve-page";

const P = E.nerve;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The line under the controls: ready, nothing runs, on its way, arrived, the second's fate. */
const status = () =>
  screen.getAllByRole("status").find((element) => /stimulus|pulse/.test(element.textContent ?? ""))?.textContent;
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const fibre = () => screen.findByRole("img", { name: P.view_fibre });
/** The fastest pace, then run. */
const runFast = () => {
  act(() => fireEvent.click(screen.getByRole("radio", { name: P.play.speeds.fast })));
  press("Start");
};

beforeEach(() => {
  mockExperiments();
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

describe("the spark in the nerve", () => {
  it("draws the fibre, the trace and the trick, every equation explained, the touch fibre ready", async () => {
    renderWithProviders(<NervePage />);
    await fibre();
    expect(screen.getByRole("img", { name: P.view_trace })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: P.view_trick })).toBeInTheDocument();
    // Five in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(13);
    expect(status()).toBe(fill(P.play.status.start, { s: "40.0", thr: "18.4" }));
    expect(screen.getByText(P.model.speed_numbers)).toBeInTheDocument();
    expect(screen.getByText(P.model.myelin_numbers)).toBeInTheDocument();
    expect(screen.getByText(P.sweet.numbers)).toBeInTheDocument();
    expect(screen.getByText(fill(P.fibre.length, { mm: "99.0" }))).toBeInTheDocument();
  });

  it("runs the touch fibre's pulse to the electrode: 0.96 ms, 66.2 m/s, a metre in 15.1 ms", async () => {
    renderWithProviders(<NervePage />);
    await fibre();
    runFast();
    await waitFor(() => expect(status()).toBe(fill(P.play.status.arrived, { t: "0.96", v: "66.2", path: "15.1" })), {
      timeout: 60_000,
    });
  }, 180_000);

  it("starts nothing under the threshold, and no second pulse half a millisecond after the first", async () => {
    renderWithProviders(<NervePage />);
    await fibre();
    setSlider(P.play.strength, "10");
    runFast();
    await waitFor(() => expect(status()).toBe(fill(P.play.status.below, { s: "10.0", thr: "18.4" })));
    setSlider(P.play.strength, "40");
    act(() => fireEvent.click(screen.getByRole("radio", { name: P.play.second_on })));
    setSlider(P.play.delay, "0.5");
    press("Start");
    await waitFor(() => expect(status()).toBe(fill(P.play.status.refractory, { d: "0.5" })), { timeout: 60_000 });
  }, 180_000);

  it("sets the squid's fibre at a press: 476 µm without myelin, its threshold 18.0 mV", async () => {
    renderWithProviders(<NervePage />);
    await fibre();
    press(P.play.fibres.squid);
    await waitFor(() => expect(status()).toBe(fill(P.play.status.start, { s: "40.0", thr: "18.0" })));
    expect(sliderText(P.play.diameter)).toMatch(/^476\.0/);
    expect(screen.getByRole("radio", { name: P.play.myelin_off })).toBeChecked();
  });

  it("sets up the pain fibre's case: 1 µm without myelin, running", async () => {
    renderWithProviders(<NervePage />);
    await fibre();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[5]));
    await waitFor(() => expect(sliderText(P.play.diameter)).toMatch(/^1\.0/));
    expect(screen.getByRole("radio", { name: P.play.myelin_off })).toBeChecked();
  });

  it("previews the touch fibre's pulse, no controls", async () => {
    renderWithProviders(<NervePreview paused />);
    expect(await fibre()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

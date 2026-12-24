/**
 * The transistor's page against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the section, the curves and the seep below the threshold,
 * every equation explained; shut, half open and open by the slider and the two buttons;
 * the lamp's brightness; the pair high, low, between and at its half; the check cases'
 * "Set it up"; the preview.
 *
 * The electrons' drift is not waited for: a reader who asked for reduced motion has them at rest.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { TransistorPage, TransistorPreview } from "./transistor-page";

const T = E.transistor;
const S = T.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const status = () => screen.getAllByRole("status").find((element) => / V\b/.test(element.textContent ?? ""));
const says = (line: string, values: Record<string, string>) =>
  waitFor(() => expect(status()).toHaveTextContent(fill(line, values)));
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const scene = () => screen.findByRole("img", { name: T.view_scene });
const glow = () => Number(screen.getByTestId("lamp").getAttribute("fill-opacity"));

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

describe("the tap for the current", () => {
  it("draws the section, the curves and the seep, every equation explained, half open at first", async () => {
    renderWithProviders(<TransistorPage />);
    await scene();
    expect(screen.getByRole("img", { name: T.view_chart })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: T.view_trick })).toBeInTheDocument();
    // Five in the model, one in how it is computed, one in the trick, six check cases.
    expect(legends()).toHaveLength(13);
    await says(S.saturated, { ma: "32.0", v: "3.40" });
    for (const line of [T.model.lamp_numbers, T.model.pair_numbers, T.sweet.numbers, T.sweet.seep_numbers]) {
      expect(screen.getByText(line)).toBeInTheDocument();
    }
  });

  it("shuts below the threshold and opens fully, the lamp dark and bright", async () => {
    renderWithProviders(<TransistorPage />);
    await scene();
    press(T.play.shut);
    await says(S.off, { gate: "0.00" });
    expect(glow()).toBe(0);
    expect(screen.queryByTestId("channel")).not.toBeInTheDocument();
    press(T.play.full);
    await says(S.linear, { ma: "97.3", v: "0.13" });
    expect(glow()).toBeGreaterThan(0.8);
    expect(screen.getByTestId("channel")).toBeInTheDocument();
    setSlider(T.play.gate, "2.1");
    await says(S.off, { gate: "2.10" });
    // Just open: a current that flows is not written as naught.
    setSlider(T.play.gate, "2.11");
    await says(S.saturated, { ma: fill(S.under, { ma: "0.1" }), v: "5.00" });
    setSlider(T.play.gate, "3");
    await says(S.linear, { ma: "88.8", v: "0.56" });
  });

  it("lets through less with a weaker supply or a lamp of more resistance", async () => {
    renderWithProviders(<TransistorPage />);
    await scene();
    press(T.play.full);
    setSlider(T.play.supply, "8");
    await says(S.linear, { ma: "155.6", v: "0.22" });
    setSlider(T.play.load, "500");
    await says(S.linear, { ma: "16.0", v: "0.02" });
  });

  it("turns the input round with a pair, no current at either end", async () => {
    renderWithProviders(<TransistorPage />);
    await scene();
    pick(T.play.kinds.pair);
    expect(await screen.findByRole("img", { name: T.view_pair })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: T.view_curve })).toBeInTheDocument();
    press(T.play.shut);
    await says(S.high, { gate: "0.00", v: "5.00" });
    expect(screen.getByTestId("level")).toHaveAttribute("height", "180");
    press(T.play.full);
    await says(S.low, { gate: "5.00", v: "0.00" });
    setSlider(T.play.input, "2.4");
    await says(S.both, { gate: "2.40", ma: "11.5", v: "4.90" });
    setSlider(T.play.input, "2.5");
    await says(S.half, { ma: "20.5", v: "2.50" });
  });

  it("sets up the check cases, one transistor or the pair", async () => {
    renderWithProviders(<TransistorPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    await says(S.linear, { ma: "75.5", v: "0.13" });
    act(() => fireEvent.click(buttons[3]));
    await says(S.both, { gate: "2.30", ma: "5.1", v: "4.97" });
    act(() => fireEvent.click(buttons[4]));
    await says(S.off, { gate: "1.90" });
  });

  it("previews the transistor with its lamp, no controls", async () => {
    renderWithProviders(<TransistorPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

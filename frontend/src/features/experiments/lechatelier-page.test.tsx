/**
 * The page of the reaction that runs back against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the three views, every equation explained; the gas pressed and let go;
 * a slow piston, warm glass and a moment set by hand; the check cases' "Set it up"; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { LechatelierPage, LechatelierPreview } from "./lechatelier-page";
import { useTried } from "./tried";

const L = E.lechatelier;
const S = L.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const status = () => screen.getAllByRole("status").map((element) => element.textContent);
const says = (text: string) => waitFor(() => expect(status()).toContain(text));
const tube = () => screen.findByRole("img", { name: L.view_tube });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
  // Nothing moves by itself: what is read here does not wait for a frame.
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

describe("the reaction that runs back", () => {
  it("draws the tube, the chart and the two ways to look, every equation explained, the gas at rest", async () => {
    renderWithProviders(<LechatelierPage />);
    expect(await tube()).toBeInTheDocument();
    for (const name of [L.view_chart, L.view_sides]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Four in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    await says(fill(S.rest, { celsius: "25", share: "40" }));
    expect(screen.getByText(fill(L.scene.state, { celsius: "25", bar: "1.0" }))).toBeInTheDocument();
  });

  it("is at its darkest once pressed, then pales, and at its palest once let go", async () => {
    renderWithProviders(<LechatelierPage />);
    await tube();
    press(L.play.press);
    await says(fill(S.press_after, { celsius: "48", denser: "2.72", settled: "1.52" }));
    setSlider(L.play.seconds, "10.2");
    await says(fill(S.press_end, { denser: "1.53", extreme: "2.72", extreme_c: "48" }));
    press(L.play.let_go);
    await says(fill(S.release_after, { celsius: "2", denser: "0.31", settled: "0.66" }));
    expect(screen.getByRole("button", { name: L.play.press })).toBeInTheDocument();
  });

  it("says that the piston is still going in half way", async () => {
    renderWithProviders(<LechatelierPage />);
    await tube();
    setSlider(L.play.seconds, "0.1");
    await waitFor(() => expect(sliderText(L.play.seconds)).toMatch(/^0\.1/));
    expect(status().join(" ")).toContain(S.press_moving.split(".")[0]);
  });

  it("holds more single molecules in warm glass", async () => {
    renderWithProviders(<LechatelierPage />);
    await tube();
    setSlider(L.play.wall, "80");
    await says(fill(S.rest, { celsius: "80", share: "90" }));
  });

  it("sets up the check cases", async () => {
    renderWithProviders(<LechatelierPage />);
    await tube();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    await waitFor(() => expect(sliderText(L.play.wall)).toMatch(/^77\b/));
    act(() => fireEvent.click(buttons[3]));
    await says(fill(S.press_end, { denser: "1.53", extreme: "2.72", extreme_c: "48" }));
  });

  it("previews the tube, no controls", async () => {
    renderWithProviders(<LechatelierPreview paused />);
    expect(await tube()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

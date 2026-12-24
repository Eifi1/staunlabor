/**
 * The page of red and blue cabbage against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the glass, its two charts and the green taken apart, every equation explained;
 * the liquids poured in; the pH and the dye by the sliders; the check cases' "Set it up"; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { CabbagePage, CabbagePreview } from "./cabbage-page";
import { useTried } from "./tried";

const C = E.cabbage;
const S = C.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const status = () => screen.getAllByRole("status").map((element) => element.textContent);
const says = (text: string) => waitFor(() => expect(status()).toContain(text));
const glass = () => screen.findByRole("img", { name: C.view_glass });
const pour = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));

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

describe("red cabbage, blue cabbage", () => {
  it("draws the glass, its charts and the green taken apart, every equation explained, in vinegar", async () => {
    renderWithProviders(<CabbagePage />);
    expect(await glass()).toBeInTheDocument();
    for (const name of [C.view_light, C.view_chart, C.view_green]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // Two in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(10);
    await says(fill(S.red, { ph: "2.50", red: "97" }));
    expect(screen.getByText("pH 2.50")).toBeInTheDocument();
  });

  it("goes through all its colours with what is poured in", async () => {
    renderWithProviders(<CabbagePage />);
    await glass();
    pour(C.liquids.water);
    await says(fill(S.blue, { ph: "7.00", blue: "41" }));
    pour(C.liquids.baking);
    await says(fill(S.blue, { ph: "8.35", blue: "94" }));
    expect(screen.getByRole("button", { name: C.liquids.baking })).toHaveAttribute("aria-pressed", "true");
    pour(C.liquids.ammonia);
    await says(fill(S.turquoise, { ph: "11.25", blue: "22", yellow: "78" }));
    pour(C.liquids.washing);
    await says(fill(S.green, { ph: "11.64", blue: "10", yellow: "90" }));
    pour(C.liquids.lye);
    await says(fill(S.yellow, { ph: "14.00", yellow: "100" }));
    expect(screen.getByText(C.play.most_edge)).toBeInTheDocument();
  });

  it("is purple in between, and another colour with more dye", async () => {
    renderWithProviders(<CabbagePage />);
    await glass();
    setSlider(C.play.ph, "6");
    await says(fill(S.purple, { ph: "6.00", purple: "93" }));
    setSlider(C.play.ph, "7");
    await says(fill(S.blue, { ph: "7.00", blue: "41" }));
    setSlider(C.play.strength, "40");
    await says(fill(S.purple, { ph: "7.00", purple: "59" }));
  });

  it("sets up the check cases", async () => {
    renderWithProviders(<CabbagePage />);
    await glass();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    await waitFor(() => expect(sliderText(C.play.ph)).toMatch(/^8\.15/));
    act(() => fireEvent.click(buttons[5]));
    await says(fill(S.green, { ph: "11.64", blue: "10", yellow: "90" }));
  });

  it("previews the glass, no controls", async () => {
    renderWithProviders(<CabbagePreview paused />);
    expect(await glass()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

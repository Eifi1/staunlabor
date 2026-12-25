/**
 * The page of the metals that melt sooner together, its start the real engine's (`src/test/experiments.ts`): the
 * crucible, the curve and both charts, every equation explained; 40 % of tin from the melt over the paste to the halt and
 * the solid; the pure metals and the alloy that melts first; the check cases' "Set it up"; the preview.
 *
 * The run itself is not waited for: the slider sets the clock.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { SolderPage, SolderPreview } from "./solder-page";

const T = E.solder;
const S = T.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The line under the sliders: what is in the crucible now. */
const status = () => screen.getAllByRole("status").find((element) => /°C/.test(element.textContent ?? ""));
const says = (line: string, values: Record<string, string>) =>
  waitFor(() => expect(status()).toHaveTextContent(fill(line, values)));
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const scene = () => screen.findByRole("img", { name: T.view_scene });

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

describe("the metals that melt sooner together", () => {
  it("draws the crucible, the curve and the charts, every equation explained, all liquid yet", async () => {
    renderWithProviders(<SolderPage />);
    await scene();
    for (const name of [T.view_curve, T.view_ideal, T.view_melting])
      expect(screen.getByLabelText(name)).toBeInTheDocument();
    // Three in the model, three in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    await says(S.melt, { t: "350.0", begins: "234.9" });
    expect(screen.queryByTestId("lever")).not.toBeInTheDocument();
    expect(screen.getByTestId("grams")).toHaveAttribute("data-melt", "100");
    for (const line of [
      T.model.lever_numbers,
      T.model.halt_numbers,
      T.model.ideal_numbers,
      T.sweet.trick,
      T.sweet.paste,
    ])
      expect(screen.getByText(line)).toBeInTheDocument();
  });

  it("turns 40 % of tin into a paste, halts at 182.2 °C and is solid in the end", async () => {
    renderWithProviders(<SolderPage />);
    await scene();
    setSlider(T.play.minutes, "2");
    await waitFor(() => expect(status()).toHaveTextContent(/lead-rich crystals/));
    expect(screen.getByTestId("lever")).toBeInTheDocument();
    setSlider(T.play.minutes, "4");
    await waitFor(() => expect(status()).toHaveTextContent(/182\.2 °C, and the thermometer stands still/));
    setSlider(T.play.minutes, "7.5");
    await waitFor(() => expect(status()).toHaveTextContent(/all is solid/));
    expect(screen.getByTestId("grams")).toHaveAttribute("data-melt", "0");
    expect(screen.queryByTestId("lever")).not.toBeInTheDocument();
    press("Start again");
    await says(S.melt, { t: "350.0", begins: "234.9" });
    expect(sliderText(T.play.tin)).toMatch(/^40/);
  });

  it("pours the pure metals and the alloy that melts first", async () => {
    renderWithProviders(<SolderPage />);
    await scene();
    press(T.play.preset.lead);
    await says(S.melt, { t: "350.0", begins: "327.5" });
    press(T.play.preset.tin);
    await says(S.melt, { t: "350.0", begins: "231.9" });
    press(T.play.preset.lowest);
    await says(S.melt, { t: "350.0", begins: "182.3" });
  });

  it("has the tin's crystals first where there is much tin", async () => {
    renderWithProviders(<SolderPage />);
    await scene();
    setSlider(T.play.tin, "80");
    setSlider(T.play.minutes, "5");
    await waitFor(() => expect(status()).toHaveTextContent(/tin-rich crystals/));
  });

  it("sets up the lever's case and pure tin's halt", async () => {
    renderWithProviders(<SolderPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    await says(S.halt, { t: "182.2", melt: "48.8" });
    act(() => fireEvent.click(buttons[4]));
    await says(S.halt, { t: "231.9", melt: "100.0" });
  });

  it("previews the cooling alloy, no controls", async () => {
    renderWithProviders(<SolderPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

/**
 * The salted ice's page, its start the real engine's (`src/test/experiments.ts`): the
 * glass and the two charts, every equation explained; ice at 0 °C with nothing melted,
 * five grams of salt and −21.1 °C at once, more salt and no colder; ice too cold for
 * salt; the room's heat until the ice is gone; the check cases' "Set it up"; the preview.
 *
 * The run itself is not waited for: the slider lets the heat in.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { SalticePage, SalticePreview } from "./saltice-page";

const T = E.saltice;
const S = T.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The line under the sliders: what lies in the glass now. */
const status = () => screen.getAllByRole("status").find((element) => /°C/.test(element.textContent ?? ""));
const says = (line: string, values: Record<string, string> = {}) =>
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

describe("why salt melts ice", () => {
  it("draws the glass and both charts, every equation explained, nothing melted yet", async () => {
    renderWithProviders(<SalticePage />);
    await scene();
    expect(screen.getByLabelText(T.view_line)).toBeInTheDocument();
    expect(screen.getByRole("img", { name: T.view_road })).toBeInTheDocument();
    // Three in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(10);
    await says(S.ice_start);
    expect(screen.queryByTestId("dot")).not.toBeInTheDocument();
    for (const line of [T.model.line_numbers, T.model.closed_numbers, T.sweet.numbers, T.sweet.road]) {
      expect(screen.getByText(line)).toBeInTheDocument();
    }
  });

  it("drops to −21.1 °C with the first five grams, and no further with more", async () => {
    renderWithProviders(<SalticePage />);
    await scene();
    press(T.play.spoon);
    await says(S.plateau, { t: "−21.1", melted: "14.4", salt: "0.6" });
    expect(screen.getByTestId("dot")).toBeInTheDocument();
    for (let i = 0; i < 7; i += 1) press(T.play.spoon);
    await says(S.plateau, { t: "−21.1", melted: "16.5", salt: "35.0" });
    expect(screen.getByRole("button", { name: T.play.spoon })).toBeDisabled();
  });

  it("stops sooner with less salt, the salt all dissolved", async () => {
    renderWithProviders(<SalticePage />);
    await scene();
    setSlider(T.play.salt, "3");
    await says(S.climbing, { t: "−17.3", melted: "11.5" });
  });

  it("melts nothing where the ice is colder than the brine's end", async () => {
    renderWithProviders(<SalticePage />);
    await scene();
    setSlider(T.play.ice, "-25");
    await says(S.ice_cold, { t: "−25.0" });
    setSlider(T.play.salt, "30");
    await says(S.frozen, { t: "−25.0", least: "−21.1" });
    expect(screen.getByTestId("brine")).toHaveAttribute("height", "0");
  });

  it("lets the room's heat in until the ice is gone, and starts over", async () => {
    renderWithProviders(<SalticePage />);
    await scene();
    setSlider(T.play.heat, "10");
    await says(S.ice_melting, { melted: "30.0" });
    setSlider(T.play.salt, "10");
    setSlider(T.play.heat, "31.8");
    await says(S.gone, { t: "−5.9", heat: "31.8" });
    press("Start again");
    await says(S.ice_start);
    expect(sliderText(T.play.salt)).toMatch(/^0/);
  });

  it("sets up the 20 % brine's and the closed glass's case", async () => {
    renderWithProviders(<SalticePage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    await says(S.gone, { t: "−16.5", heat: "27.7" });
    act(() => fireEvent.click(buttons[5]));
    await says(S.plateau, { t: "−21.1", melted: "14.4", salt: "0.6" });
  });

  it("previews the salted glass, no controls", async () => {
    renderWithProviders(<SalticePreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.getByTestId("dot")).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

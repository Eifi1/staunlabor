/**
 * The page of blood's oxygen against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the four drawings, every equation
 * explained; 45 ml a litre at rest, 157 at work, 71 on Everest; a calm breath
 * there that leaves none; a tissue at the lung's own pressure; the four carriers
 * and the acid that shifts only blood; the check cases' "Set it up"; the preview.
 *
 * It is read for a reader who asked for reduced motion, for whom the blood waits
 * for the Run button, so no frame has to be waited for.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { OxygenPage, OxygenPreview } from "./oxygen-page";

const P = E.oxygen;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The line under the sliders: what is loaded, what is left, what is handed over. */
const status = () =>
  screen.getAllByRole("status").find((element) => /lung/.test(element.textContent ?? ""))?.textContent;
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const swap = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const blood = () => screen.findByRole("img", { name: P.view_blood });
const AT_REST = { lung: "104", loaded: "98", tissue: "40", left: "75", ml: "45", share: "23" };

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

describe("how blood loads and unloads oxygen", () => {
  it("draws the blood and the three charts, explains every equation, and gives 45 ml at rest", async () => {
    renderWithProviders(<OxygenPage />);
    await blood();
    for (const view of [P.view_curve, P.view_climb, P.view_trick]) {
      expect(screen.getByRole("img", { name: view })).toBeInTheDocument();
    }
    // Five in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(13);
    expect(status()).toBe(fill(P.play.status.gives, AT_REST));
    expect(screen.getByText(P.model.best_numbers)).toBeInTheDocument();
    expect(screen.getByText(P.sweet.numbers)).toBeInTheDocument();
  });

  it("gives 157 ml in a working muscle, 71 on Everest, and “Rest” puts everything back", async () => {
    renderWithProviders(<OxygenPage />);
    await blood();
    press(P.play.at_work);
    await waitFor(() => expect(status()).toMatch(/hands over 157 ml of oxygen, 80 %/));
    press(P.play.everest);
    await waitFor(() => expect(status()).toMatch(/In the lung 35 mmHg: 67 % .* hands over 71 ml/));
    expect(sliderText(P.play.height)).toMatch(/^8,?848\b/);
    press(P.play.at_rest);
    await waitFor(() => expect(status()).toBe(fill(P.play.status.gives, AT_REST)));
  });

  it("leaves no oxygen in the lung on Everest at a calm breath, and gives less than at rest higher up", async () => {
    renderWithProviders(<OxygenPage />);
    await blood();
    setSlider(P.play.height, "3454");
    await waitFor(() => expect(status()).toMatch(/51 mmHg: 85 % .* That is less than at rest at sea level\.$/));
    setSlider(P.play.height, "8848");
    await waitFor(() => expect(status()).toBe(P.play.status.breathless));
    setSlider(P.play.breathing, "3");
    await waitFor(() => expect(status()).toBe(fill(P.play.status.level, { p: "28" })));
  });

  it("swaps the carrier, and shifts only blood by acid", async () => {
    renderWithProviders(<OxygenPage />);
    await blood();
    press(P.play.at_work);
    swap(P.play.carriers.myoglobin);
    await waitFor(() => expect(status()).toMatch(/89 % still\. Each litre of blood hands over 17 ml/));
    expect(screen.getByRole("slider", { name: new RegExp(`^${P.play.ph}`) })).toBeDisabled();
    setSlider(P.play.hill, "2.7");
    expect(screen.getByRole("slider", { name: new RegExp(`^${P.play.ph}`) })).toBeEnabled();
    swap(P.play.carriers.blood);
    await waitFor(() => expect(status()).toMatch(/hands over 157 ml/));
    setSlider(P.play.p50, "19");
    setSlider(P.play.tissue, "40");
    setSlider(P.play.ph, "7.4");
    await waitFor(() => expect(status()).toMatch(/104 mmHg: 99 % .* hands over 22 ml/));
  });

  it("sets up the summit and the best carrier", async () => {
    renderWithProviders(<OxygenPage />);
    await blood();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    await waitFor(() => expect(status()).toMatch(/In the lung 35 mmHg/));
    act(() => fireEvent.click(buttons[5]));
    await waitFor(() => expect(status()).toMatch(/104 mmHg: 78 % .* hands over 114 ml/));
  });

  it("previews the blood, no controls", async () => {
    renderWithProviders(<OxygenPreview paused />);
    expect(await blood()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

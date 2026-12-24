/**
 * The page of the bottle that fizzes against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the bottle, the course and the trick drawn, every
 * equation explained; the cap turned open and shut; the germs, the warmth and the drink
 * tell what goes on; the check cases' "Set it up"; the preview.
 *
 * The twelve seconds of a run are not waited for: a case sets the bottle to its moment.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { SodaPage, SodaPreview } from "./soda-page";

const O = E.soda;
const S = O.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const says = (line: string, values: Record<string, string> = {}) =>
  waitFor(() => expect(screen.getByText(fill(line, values))).toBeInTheDocument());
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const scene = () => screen.findByRole("img", { name: O.view_scene });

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

describe("the bottle that fizzes", () => {
  it("draws the bottle, the course and the trick, every equation explained", async () => {
    renderWithProviders(<SodaPage />);
    await scene();
    expect(screen.getByRole("img", { name: O.view_course })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: O.view_trick })).toBeInTheDocument();
    // Three in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    await says(S.shut, { bar: "4.0", left: "6.7" });
    expect(screen.queryByTestId("bubble")).not.toBeInTheDocument();
    expect(screen.getByTestId("hollow").dataset.state).toBe("shut");
  });

  it("bubbles once the cap is off, and is shut again with less", async () => {
    renderWithProviders(<SodaPage />);
    await scene();
    press(O.play.open);
    await says(S.bubbles, { left: "6.7", needs: "4.0", critical: "0.5", size: "5.0" });
    expect(screen.getAllByTestId("bubble").length).toBeGreaterThan(10);
    expect(screen.getByTestId("critical")).toBeInTheDocument();
    press(O.play.shut);
    await says(S.again, { neck: "4", left: "6.4", bar: "4.8" });
    setSlider(O.play.litres, "0.5");
    await says(S.again, { neck: "54", left: "3.1", bar: "2.9" });
  });

  it("opens and shuts a new bottle for the one who drinks from it, and starts anew", async () => {
    renderWithProviders(<SodaPage />);
    await scene();
    setSlider(O.play.grams, "8");
    setSlider(O.play.litres, "0.5");
    await waitFor(() => expect(screen.getByTestId("bottle").dataset.cap).toBe("again"));
    expect(sliderText(O.play.grams)).not.toContain("8.0");
    press("Start again");
    await waitFor(() => expect(screen.getByTestId("bottle").dataset.cap).toBe("new"));
    expect(sliderText(O.play.grams)).toContain("8.0");
    expect(sliderText(O.play.litres)).toContain("1.00");
  });

  it("gives no bubble without hollows, and presses harder when warm", async () => {
    renderWithProviders(<SodaPage />);
    await scene();
    setSlider(O.play.celsius, "45");
    await says(S.shut, { bar: "6.8", left: "6.5" });
    setSlider(O.play.celsius, "20");
    pick(O.play.kinds.still);
    press(O.play.open);
    await says(S.still, { left: "6.7" });
    expect(screen.queryByTestId("bubble")).not.toBeInTheDocument();
    expect(screen.getByTestId("hollow").dataset.state).toBe("none");
    setSlider(O.play.grams, "1");
    await says(S.flat, { left: "1.0" });
  });

  it("falls silent below what its hollows need, and warms up to bubbles again", async () => {
    renderWithProviders(<SodaPage />);
    await scene();
    press(O.play.open);
    setSlider(O.play.grams, "2.1");
    await says(S.silent, { left: "2.1", size: "5.0" });
    expect(screen.getByTestId("hollow").dataset.state).toBe("small");
    setSlider(O.play.celsius, "35");
    await waitFor(() => expect(screen.getByTestId("hollow").dataset.state).toBe("grows"));
  });

  it("sets up the mint's bottle and the one shut half empty", async () => {
    renderWithProviders(<SodaPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[4]));
    await waitFor(() => expect(screen.getByText(fill(O.scene.after_min, { t: "1.0" }))).toBeInTheDocument());
    act(() => fireEvent.click(buttons[5]));
    await says(S.again, { neck: "54", left: "3.1", bar: "2.9" });
  });

  it("previews the shut bottle, no controls", async () => {
    renderWithProviders(<SodaPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.getByTestId("bottle").dataset.cap).toBe("new");
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

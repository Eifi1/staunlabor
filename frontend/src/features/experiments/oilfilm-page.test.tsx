/**
 * The oil film's page against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): a ruler short of the edge, at it and past it; the
 * range the reading error leaves; the tub that fills; the pond in metres; a
 * molecule's shape and the molecules in a mole; every equation explained; the check
 * cases' "Set it up"; the oil spreading; the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { OilfilmPage, OilfilmPreview } from "./oilfilm-page";

const T = E.oilfilm;
const S = T.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The line under the sliders. */
const says = (line: string, values: Record<string, string> = {}) =>
  waitFor(() =>
    expect(
      screen.getAllByRole("status").map((one) => one.textContent),
      fill(line, values),
    ).toContain(fill(line, values)),
  );
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
/** A place: the choice's own role is the kit's. */
const go = (name: string) => act(() => fireEvent.click(screen.getByText(name)));
const water = (place: "dish" | "tub" | "pond") => screen.findByRole("img", { name: T.view_water[place] });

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

describe("the oil one molecule thin", () => {
  it("starts with a ruler short of the oil's edge and explains every equation", async () => {
    renderWithProviders(<OilfilmPage />);
    await water("dish");
    await says(S.short, { film: "1.99" });
    expect(screen.getByRole("img", { name: T.view_side })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: T.view_chart })).toBeInTheDocument();
    // Four in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    for (const line of [T.model.height_numbers, T.model.errors_numbers, T.sweet.trick, T.sweet.line]) {
      expect(screen.getByText(line)).toBeInTheDocument();
    }
  });

  it("reads the height of a molecule at the edge, with what the error leaves open", async () => {
    renderWithProviders(<OilfilmPage />);
    await water("dish");
    press(T.play.measure);
    await says(S.read, { width: "10.7 cm", film: "1.11", low: "1.01", high: "1.23" });
    setSlider(T.play.error, "0");
    await says(S.sharp, { width: "10.7 cm", film: "1.11" });
    expect(screen.getByText(T.play.mole_real)).toBeInTheDocument();
    setSlider(T.play.ruler, "13");
    await says(S.past, { film: "0.75" });
    // Four times the oil, twice the width, the same height.
    setSlider(T.play.oil, "40");
    press(T.play.measure);
    await says(S.sharp, { width: "21.3 cm", film: "1.12" });
  });

  it("fills the tub and says that the oil lies higher there", async () => {
    renderWithProviders(<OilfilmPage />);
    await water("dish");
    go(T.play.places.tub);
    await water("tub");
    await says(S.short, { film: "2.55" });
    setSlider(T.play.oil, "0.9");
    press(T.play.measure);
    await says(S.full, { free: "94 cm", film: "1.62" });
    setSlider(T.play.oil, "0.5");
    press(T.play.measure);
    await says(S.read, { width: "70.0 cm", film: "1.30", low: "1.18", high: "1.44" });
  });

  it("reads the pond in metres, and goes back to the dish", async () => {
    renderWithProviders(<OilfilmPage />);
    await water("dish");
    go(T.play.places.pond);
    await water("pond");
    press(T.play.measure);
    await says(S.read, { width: "44 m", film: "1.32", low: "1.19", high: "1.46" });
    go(T.play.places.dish);
    await water("dish");
    await says(S.short, { film: "1.99" });
  });

  it("draws molecules narrower the slenderer they are, and one band where they are too many", async () => {
    renderWithProviders(<OilfilmPage />);
    await water("dish");
    press(T.play.measure);
    await waitFor(() => expect(screen.getAllByTestId("molecule")).toHaveLength(10));
    setSlider(T.play.slender, "2");
    await waitFor(() => expect(screen.getAllByTestId("molecule")).toHaveLength(20));
    setSlider(T.play.ruler, "30");
    setSlider(T.play.slender, "6");
    await waitFor(() => expect(screen.queryAllByTestId("molecule")).toHaveLength(0));
    setSlider(T.play.ruler, "0.3");
    await says(S.short, { film: "1,415" });
    expect(screen.getAllByTestId("molecule")).toHaveLength(1);
  });

  it("sets up the check cases: Rayleigh's tub, Franklin's pond, Bayreuth's drop", async () => {
    renderWithProviders(<OilfilmPage />);
    await water("dish");
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    await says(S.full, { free: "94 cm", film: "1.62" });
    act(() => fireEvent.click(buttons[1]));
    await water("pond");
    await says(S.past, { film: "0.98" });
    act(() => fireEvent.click(buttons[3]));
    await water("dish");
    await says(S.past, { film: "0.75" });
  });

  it("lets the oil spread and settles", async () => {
    renderWithProviders(<OilfilmPage />);
    await water("dish");
    press(T.play.drop);
    await says(S.spreading);
    // The one line, not a search of the page: a frame counts for 0.05 s at most, and a search costs several.
    const line = screen.getByText(S.spreading);
    await waitFor(() => expect(line.textContent).toBe(fill(S.short, { film: "1.99" })), { timeout: 60_000 });
  }, 180_000);

  it("previews the dish, no controls", async () => {
    renderWithProviders(<OilfilmPreview paused />);
    expect(await water("dish")).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

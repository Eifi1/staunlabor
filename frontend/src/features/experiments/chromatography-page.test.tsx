/**
 * The black pen's page against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the strip and the trick's drawing, every equation
 * explained; the stroke dry, reached, coming apart and apart; the pens, the single
 * dye among them; a setting that never comes apart; the check cases' "Set it up";
 * the preview.
 *
 * The clock itself is not waited for: the button and the slider let the time pass.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { ChromatographyPage, ChromatographyPreview } from "./chromatography-page";

const T = E.chromatography;
const S = T.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The line under the sliders: where the water is and whether the dyes are apart. */
const status = () => screen.getAllByRole("status").find((element) => /stroke/.test(element.textContent ?? ""));
const says = (line: string, values: Record<string, string> = {}) =>
  waitFor(() => expect(status()).toHaveTextContent(fill(line, values)));
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const scene = () => screen.findByRole("img", { name: T.view_strip });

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

describe("the black pen drawn apart", () => {
  it("draws the strip and the trick, every equation explained, the stroke still dry", async () => {
    renderWithProviders(<ChromatographyPage />);
    await scene();
    expect(screen.getByRole("img", { name: T.view_trick })).toBeInTheDocument();
    // Four in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    await says(S.start);
    expect(screen.getAllByTestId("band")).toHaveLength(3);
    for (const line of [T.model.front_numbers, T.model.rf_numbers, T.model.width_numbers, T.sweet.numbers]) {
      expect(screen.getByText(line)).toBeInTheDocument();
    }
  });

  it("carries the black stroke's three dyes apart", async () => {
    renderWithProviders(<ChromatographyPage />);
    await scene();
    setSlider(T.play.time, "0.3");
    await says(S.below, { front: "13.0" });
    setSlider(T.play.time, "10");
    await says(S.together, { way: "60.1", gap: "12.0", width: "10.7", percent: "1" });
    press(T.play.to_apart);
    await says(S.apart, { way: "105.4", gap: "21.1", width: "14.1" });
    expect(screen.getByRole("button", { name: T.play.to_apart })).toBeDisabled();
    setSlider(T.play.time, "40");
    await says(S.apart, { way: "135.1", gap: "27.0", width: "15.9" });
  });

  it("tells the pens by their dyes: two in the green one, one in the red", async () => {
    renderWithProviders(<ChromatographyPage />);
    await scene();
    pick(T.play.pens.green);
    expect(screen.getAllByTestId("band")).toHaveLength(2);
    press(T.play.to_apart);
    await waitFor(() => expect(status()).toHaveTextContent("all the dyes are apart"));
    pick(T.play.pens.red);
    setSlider(T.play.time, "40");
    await says(S.single, { way: "135.1", width: "16.6" });
    expect(screen.getAllByTestId("band")).toHaveLength(1);
    expect(screen.queryByText(T.play.gap_tile)).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: T.play.to_apart })).toBeDisabled();
  });

  it("says when the dyes do not come apart on this strip", async () => {
    renderWithProviders(<ChromatographyPage />);
    await scene();
    setSlider(T.play.step, "2");
    setSlider(T.play.time, "40");
    await waitFor(() => expect(status()).toHaveTextContent(S.never));
    expect(screen.getByRole("button", { name: T.play.to_apart })).toBeDisabled();
  });

  it("draws other molecules by lot at the same place", async () => {
    renderWithProviders(<ChromatographyPage />);
    const view = await scene();
    setSlider(T.play.time, "20");
    const before = view.innerHTML;
    press(T.play.draw);
    await waitFor(() => expect(view.innerHTML).not.toBe(before));
  });

  it("sets up the dye held three times as long and the green pen's 0.13 %", async () => {
    renderWithProviders(<ChromatographyPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    await waitFor(() => expect(status()).toHaveTextContent("100.0 mm past the stroke. This pen holds only one dye"));
    act(() => fireEvent.click(buttons[5]));
    await waitFor(() => expect(status()).toHaveTextContent("24.0 mm past the stroke"));
    expect(screen.getAllByTestId("band")).toHaveLength(2);
  });

  it("previews the strip with the stroke coming apart, no controls", async () => {
    renderWithProviders(<ChromatographyPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.getAllByTestId("band")).toHaveLength(3);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

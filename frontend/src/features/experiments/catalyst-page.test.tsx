/**
 * The catalyst's page against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the four drawings, every equation explained; the wall too cold at the
 * start, lighting off, hot with the right, too little and too much air, and bare; the check cases'
 * "Set it up"; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { CatalystPage, CatalystPreview } from "./catalyst-page";
import { useTried } from "./tried";

const M = E.catalyst;
const S = M.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const status = () => screen.getAllByRole("status").map((element) => element.textContent);
const says = (line: string) => waitFor(() => expect(status()).toContain(line));
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const scene = () => screen.findByRole("img", { name: M.view_scene });
const warm = fill(M.play.warm, { degrees: "400" });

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

describe("the helper that stays behind", () => {
  it("draws the channels, both charts and the hills, every equation explained, the wall too cold at the start", async () => {
    renderWithProviders(<CatalystPage />);
    expect(await scene()).toBeInTheDocument();
    for (const name of [M.view_heat, M.view_mix, M.view_hill]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // Three in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    await says(fill(S.cold, { degrees: "100", co: "0" }));
  });

  it("lights off at 220 degrees and cleans both gases at 400", async () => {
    renderWithProviders(<CatalystPage />);
    await scene();
    setSlider(M.play.temperature, "220");
    await says(fill(S.lighting, { degrees: "220", co: "50", no: "50" }));
    press(warm);
    await says(fill(S.right, { co: "100", no: "100" }));
    press(fill(M.play.cold, { degrees: "20" }));
    await says(fill(S.cold, { degrees: "20", co: "0" }));
  });

  it("leaves carbon monoxide with too little air and nitric oxide with too much", async () => {
    renderWithProviders(<CatalystPage />);
    await scene();
    press(warm);
    setSlider(M.play.air, "0.97");
    await says(fill(S.rich, { co_left: "60", no: "100" }));
    // Just above light-off 48 % is left, but only 43 % lacks oxygen.
    setSlider(M.play.temperature, "245");
    setSlider(M.play.air, "0.985");
    await says(fill(S.rich, { co_left: "43", no: "91" }));
    press(warm);
    setSlider(M.play.air, "1.03");
    await says(fill(S.lean, { no_left: "95" }));
  });

  it("does nothing for the nitric oxide without the coating", async () => {
    renderWithProviders(<CatalystPage />);
    await scene();
    setSlider(M.play.temperature, "750");
    act(() => fireEvent.click(screen.getByRole("radio", { name: M.play.bare })));
    await says(fill(S.bare, { degrees: "750", co: "51" }));
  });

  it("sets up the check cases", async () => {
    renderWithProviders(<CatalystPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    await waitFor(() => expect(sliderText(M.play.temperature)).toMatch(/^750\b/));
    expect(sliderText(M.play.time)).toMatch(/^250\b/);
    await says(fill(S.bare, { degrees: "750", co: "100" }));
    act(() => fireEvent.click(buttons[5]));
    await waitFor(() => expect(sliderText(M.play.air)).toMatch(/^0\.980/));
    await says(fill(S.rich, { co_left: "50", no: "100" }));
  });

  it("previews the channels, no controls", async () => {
    renderWithProviders(<CatalystPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

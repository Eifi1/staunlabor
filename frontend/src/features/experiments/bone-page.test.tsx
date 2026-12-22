/**
 * Music through the bone's page against a mocked engine whose answer is the
 * real engine's (`src/test/experiments.ts`): the scene, the levels over the
 * tones and the trick drawn, every equation explained; the page's rod 9.4 dB
 * below the threshold in the air at 30 cm; bitten, 0.165 N and 46.4 dB above;
 * plugged, 19.6 dB more, 66.0 dB above; heard in the air at 5 cm; "Just
 * audible" setting the motion to 296 nm in the air and 0.481 nm through the
 * teeth; the check cases' "Set it up"; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { formatNumber } from "@/shared/lib/format";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { BonePage, BonePreview } from "./bone-page";

const B = E.bone;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The line under the sliders: how loud the chosen way is. */
const status = () =>
  screen.getAllByRole("status").find((element) => /dB|threshold/.test(element.textContent ?? ""))?.textContent;
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const scene = () => screen.findByRole("img", { name: B.view_scene });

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

describe("music through the bone", () => {
  it("draws the rod, the levels and the trick, every equation explained, silent in the air at first", async () => {
    renderWithProviders(<BonePage />);
    await scene();
    expect(screen.getByRole("img", { name: B.view_chart })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: B.view_trick })).toBeInTheDocument();
    // Six in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(13);
    const quiet = fill(B.play.status.air_quiet, { cm: "30", spl: formatNumber(-5.03, 1, "en"), margin: "9.4" });
    expect(status()).toBe(quiet);
    expect(screen.getByText(B.model.air_numbers)).toBeInTheDocument();
    expect(screen.getByText(B.model.teeth_numbers)).toBeInTheDocument();
    expect(screen.getByText(B.computed.numbers)).toBeInTheDocument();
    expect(screen.getByText(B.sweet.numbers)).toBeInTheDocument();
    expect(screen.getByText(`${B.trick.air_water} 0.11 %`)).toBeInTheDocument();
    expect(screen.getByText(`${B.trick.steel_air} 0.0036 %`)).toBeInTheDocument();
    expect(screen.getByText(`${B.trick.steel_water} 12 %`)).toBeInTheDocument();
  });

  it("bitten, 0.165 N are 46.4 dB above the threshold; plugged, 19.6 dB more make 66.0", async () => {
    renderWithProviders(<BonePage />);
    await scene();
    pick(B.play.ways.teeth);
    await waitFor(() => expect(status()).toBe(fill(B.play.status.teeth_heard, { force: "0.165", margin: "46.4" })));
    expect(screen.getByText("+46.4 dB")).toBeInTheDocument();
    pick(B.play.ways.plugged);
    await waitFor(() =>
      expect(status()).toBe(fill(B.play.status.plugged_heard, { occlusion: "19.6", margin: "66.0" })),
    );
  });

  it("at 5 cm the ear hears the rod through the air, 6.1 dB above the threshold", async () => {
    renderWithProviders(<BonePage />);
    await scene();
    setSlider(B.play.distance, "5");
    await waitFor(() => expect(status()).toBe(fill(B.play.status.air_heard, { cm: "5", spl: "10.5", margin: "6.1" })));
  });

  it("“Just audible” moves the rod 296 nm for the air and 0.481 nm for the teeth", async () => {
    renderWithProviders(<BonePage />);
    await scene();
    press(B.play.just);
    await waitFor(() => expect(status()).toBe(B.play.status.just));
    expect(sliderText(B.play.amplitude)).toMatch(/^296\b/);
    expect(screen.getByRole("button", { name: B.play.just })).toBeDisabled();
    pick(B.play.ways.teeth);
    await waitFor(() => expect(screen.getByRole("button", { name: B.play.just })).toBeEnabled());
    press(B.play.just);
    await waitFor(() => expect(status()).toBe(B.play.status.just));
    expect(sliderText(B.play.amplitude)).toMatch(/^0\.481\b/);
  });

  it("sets up the motion just heard in the air at 1 kHz and the plugged ears at 500 Hz", async () => {
    renderWithProviders(<BonePage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    await waitFor(() => expect(status()).toBe(B.play.status.just));
    expect(sliderText(B.play.frequency)).toMatch(/^1,?000\b/);
    act(() => fireEvent.click(buttons[2]));
    await waitFor(() =>
      expect(status()).toBe(fill(B.play.status.plugged_heard, { occlusion: "19.6", margin: "66.0" })),
    );
  });

  it("previews the rod heard by each way in turn, no controls", async () => {
    renderWithProviders(<BonePreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

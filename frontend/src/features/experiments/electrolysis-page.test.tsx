/**
 * The page of water taken apart into two gases against a mocked engine whose
 * answer is the real engine's (`src/test/experiments.ts`): the tubes, the energy
 * and the trick's drawing, every equation explained; two full tubes of water at
 * the start; straight to 50 and 25 mL after 13.4 min; no gas under 1.23 V; where
 * the work goes at 1.3, 1.48 and 3 V; another room or current
 * keeping the gas already made; the check cases' "Set it up"; and the preview.
 *
 * The page waits for its first action: the motion is turned down in every test,
 * so no clock runs by itself.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { ElectrolysisPage, ElectrolysisPreview } from "./electrolysis-page";

const W = E.electrolysis;
const S = W.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The line under the sliders: how far the tubes are, and where the work goes. */
const status = () => screen.getAllByRole("status").find((element) => / V/.test(element.textContent ?? ""))?.textContent;
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const scene = () => screen.findByRole("img", { name: W.view_scene });
const warm = (volts: string, share: string) => fill(S.warm, { volts, share });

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

describe("water taken apart into two gases", () => {
  it("draws the tubes, the energy and the trick, every equation explained, both tubes full of water", async () => {
    renderWithProviders(<ElectrolysisPage />);
    await scene();
    expect(screen.getByRole("img", { name: W.view_energy })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: W.view_trick })).toBeInTheDocument();
    // Six in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(13);
    expect(status()).toBe(`${S.fresh} ${warm("1.90", "78")}`);
    expect(screen.getByText(W.model.volume_numbers)).toBeInTheDocument();
    expect(screen.getByText(W.model.history)).toBeInTheDocument();
    expect(screen.getByText(W.model.work_numbers)).toBeInTheDocument();
    expect(screen.getByText(W.sweet.numbers)).toBeInTheDocument();
  });

  it("goes straight to 50 mL of hydrogen beside 25 mL of oxygen, and empties again", async () => {
    renderWithProviders(<ElectrolysisPage />);
    await scene();
    press(W.play.fill);
    const full = fill(S.full, { hydrogen: "50.0", oxygen: "25.0", minutes: "13.4" });
    expect(status()).toBe(`${full} ${warm("1.90", "78")}`);
    expect(screen.getByRole("button", { name: W.play.fill })).toBeDisabled();
    press("Start again");
    expect(status()).toContain(S.fresh);
  });

  it("forms no gas under 1.23 V, and says where the work goes above it", async () => {
    renderWithProviders(<ElectrolysisPage />);
    await scene();
    setSlider(W.play.volts, 1.22);
    expect(status()).toBe(fill(S.idle, { volts: "1.22", least: "1.23" }));
    expect(screen.getByRole("button", { name: W.play.fill })).toBeDisabled();
    setSlider(W.play.volts, 1.3);
    expect(status()).toBe(`${S.fresh} ${fill(S.cool, { volts: "1.30" })}`);
    setSlider(W.play.volts, 1.48);
    expect(status()).toBe(`${S.fresh} ${fill(S.even, { volts: "1.48" })}`);
    setSlider(W.play.volts, 3);
    expect(status()).toBe(`${S.fresh} ${warm("3.00", "49")}`);
  });

  it("keeps the gas already made when the room or the current changes", async () => {
    renderWithProviders(<ElectrolysisPage />);
    await scene();
    press(W.play.fill);
    // Colder, the same gas shrinks: 50 mL at 20 °C are 46.6 mL at 0 °C.
    setSlider(W.play.room, 0);
    const going = fill(S.going, { hydrogen: "46.6", oxygen: "23.3" });
    expect(status()).toBe(`${going} ${warm("1.90", "78")}`);
    setSlider(W.play.current, 2);
    expect(status()).toContain(going);
    // Warmer, the tube holds no more than its 50 mL.
    setSlider(W.play.room, 40);
    expect(status()).toContain("50.0 mL");
  });

  it("sets up the check of half an ampere for ten minutes", async () => {
    renderWithProviders(<ElectrolysisPage />);
    await scene();
    const cases = screen.getAllByRole("button", { name: new RegExp(E.checks.set_up) });
    act(() => fireEvent.click(cases[0]));
    expect(status()).toContain(fill(S.going, { hydrogen: "38.0", oxygen: "19.0" }));
  });

  it("shows only the tubes in the preview", async () => {
    renderWithProviders(<ElectrolysisPreview paused />);
    await scene();
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.queryByRole("slider")).toBeNull();
  });
});

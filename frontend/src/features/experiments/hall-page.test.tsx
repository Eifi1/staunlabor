/**
 * The Hall effect's page against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the strip, the chart and the two kinds of charge, every
 * equation explained; the copper foil's −9.00 µV; the needle's sign with each strip and
 * with the magnet turned over; no magnet; a thinner strip; the check cases' "Set it up";
 * and the preview.
 *
 * The motion is turned down in every test, so no charge moves by itself.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { HallPage, HallPreview } from "./hall-page";

const W = E.hall;
const S = W.play.status;
const says = (line: string, u: string) => line.replace("{{u}}", u);
/** The line under the sliders: which edge takes which sign, and what runs. */
const status = () =>
  screen.getAllByRole("status").find((element) => / [µm]V/.test(element.textContent ?? ""))?.textContent;
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const choose = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const scene = () => screen.findByRole("img", { name: W.view_scene });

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

describe("the current that steps aside", () => {
  it("draws the strip, the chart and the two kinds of charge, every equation explained", async () => {
    renderWithProviders(<HallPage />);
    await scene();
    for (const name of [W.view_chart, W.view_kinds]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // Three in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(10);
    expect(status()).toBe(says(S.electrons_up, "−9.00 µV"));
    expect(screen.getByText(W.scene.away)).toBeInTheDocument();
  });

  it("turns the voltage's sign over with the magnet, and shows none without one", async () => {
    renderWithProviders(<HallPage />);
    await scene();
    press(W.play.turn);
    expect(status()).toBe(says(S.electrons_down, "9.00 µV"));
    expect(screen.getByText(W.scene.towards)).toBeInTheDocument();
    setSlider(W.play.field, 0);
    expect(status()).toBe(says(S.none, "0 µV"));
    press(W.play.turn);
    expect(status()).toBe(says(S.electrons_up, "−9.00 µV"));
  });

  it("swings the other way with zinc and with p-germanium", async () => {
    renderWithProviders(<HallPage />);
    await scene();
    choose(W.play.strips.zinc);
    expect(status()).toBe(says(S.holes_up, "3.96 µV"));
    choose(W.play.strips.n_germanium);
    expect(status()).toBe(says(S.electrons_up, "−36.0 mV"));
    choose(W.play.strips.p_germanium);
    expect(status()).toBe(says(S.holes_up, "31.3 mV"));
    press(W.play.turn);
    expect(status()).toBe(says(S.holes_down, "−31.3 mV"));
  });

  it("gives twice the voltage from a strip half as thick", async () => {
    renderWithProviders(<HallPage />);
    await scene();
    setSlider(W.play.thickness, 9);
    expect(status()).toBe(says(S.electrons_up, "−18.0 µV"));
  });

  it("sets up the check on n-germanium, strip and all", async () => {
    renderWithProviders(<HallPage />);
    await scene();
    const cases = screen.getAllByRole("button", { name: new RegExp(E.checks.set_up) });
    act(() => fireEvent.click(cases[3]));
    expect(status()).toBe(says(S.electrons_up, "−43.2 mV"));
  });

  it("shows only the strip in the preview", async () => {
    renderWithProviders(<HallPreview paused />);
    await scene();
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.queryByRole("slider")).toBeNull();
  });
});

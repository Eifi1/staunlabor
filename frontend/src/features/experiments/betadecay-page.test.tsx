/**
 * The page of the energy that was missing against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; one decay and a hundred; the electron alone, which
 * has the whole energy every time; another nucleus, whose count begins anew; the neutrino's mass at the end; the end of
 * the count; the check cases' "Set it up"; and the preview. The visitor asks for reduced motion, so nothing decays until
 * a button is pressed.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { BetadecayPage, BetadecayPreview } from "./betadecay-page";

const M = E.betadecay;
const P = M.play;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The line beside the drawing, not the empty one the kit keeps for its own announcements. */
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent)
    .find(Boolean) ?? "";
const says = (line: string, values: Record<string, string>) => waitFor(() => expect(status()).toBe(fill(line, values)));
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const scene = () => screen.findByRole("img", { name: M.view_scene });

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

describe("the energy that was missing", () => {
  it("draws the decays, the spectrum, its end and the heat, every equation explained", async () => {
    renderWithProviders(<BetadecayPage />);
    await scene();
    for (const view of [M.view_chart, M.view_end, M.view_heat]) {
      expect(screen.getByRole("img", { name: view })).toBeInTheDocument();
    }
    // Four in the background, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    await says(P.status.none, { end: "1,161.5" });
    expect(screen.getByText(M.model.balance_numbers)).toBeInTheDocument();
    expect(screen.getByText(M.sweet.trick)).toBeInTheDocument();
  });

  it("lets one nucleus decay, then a hundred more", async () => {
    renderWithProviders(<BetadecayPage />);
    await scene();
    press(P.one);
    await says(P.status.shared, { count: "1", last: "294.7", end: "1,161.5", gone: "866.8" });
    press(P.many);
    await says(P.status.shared, { count: "101", last: "387.7", end: "1,161.5", gone: "773.8" });
    expect(screen.getByText(fill(M.chart.mean, { mean: "320.3" }))).toBeInTheDocument();
  });

  it("gives every electron the whole energy if it flies alone, and draws no neutrino's end", async () => {
    renderWithProviders(<BetadecayPage />);
    await scene();
    press(P.many);
    pick(P.partners.alone);
    await says(P.status.none, { end: "1,161.5" });
    press(P.many);
    await says(P.status.alone, { count: "100", end: "1,161.5" });
    expect(screen.queryByRole("img", { name: M.view_end })).not.toBeInTheDocument();
  });

  it("begins anew with another nucleus", async () => {
    renderWithProviders(<BetadecayPage />);
    await scene();
    press(P.many);
    pick(P.nuclei.tritium);
    await says(P.status.none, { end: "18.59" });
  });

  it("keeps the count when the neutrino's mass changes, and leaves no electron in the last electronvolt", async () => {
    renderWithProviders(<BetadecayPage />);
    await scene();
    press(P.one);
    setSlider(P.mass, "1.5");
    await waitFor(() => expect(screen.getByText(P.last_ev_none)).toBeInTheDocument());
    expect(status()).toBe(fill(P.status.shared, { count: "1", last: "294.7", end: "1,161.5", gone: "866.8" }));
  });

  it("stops counting at two thousand", async () => {
    renderWithProviders(<BetadecayPage />);
    await scene();
    for (let k = 0; k < 20; k += 1) press(P.many);
    await waitFor(() => expect(screen.getByRole("button", { name: P.many })).toBeDisabled());
    expect(status()).toContain("2,000");
  });

  it("sets up the check cases", async () => {
    renderWithProviders(<BetadecayPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    // The last case: tritium, a neutrino of 1 eV.
    act(() => fireEvent.click(buttons[5]));
    await waitFor(() => expect(sliderText(P.mass)).toMatch(/^1[.,]00/));
    expect(screen.getByRole("radio", { name: P.nuclei.tritium })).toBeChecked();
    expect(status()).toContain("100");
  });

  it("previews the scene alone, no controls", async () => {
    renderWithProviders(<BetadecayPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

/**
 * The creeping helium's page against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the three views, every equation explained; an hour on and on until
 * the cup is empty, and full again; too warm to creep, and cooled; a wider cup; the check cases'
 * "Set it up"; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { HeliumPage, HeliumPreview } from "./helium-page";
import { useTried } from "./tried";

const H = E.helium;
const S = H.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const status = () => screen.getAllByRole("status").map((element) => element.textContent);
const says = (text: string) => waitFor(() => expect(status()).toContain(text));
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const cup = () => screen.findByRole("img", { name: H.view_cup });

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

describe("the cup that empties itself", () => {
  it("draws the cup, its level and the share, every equation explained, the cup full at the start", async () => {
    renderWithProviders(<HeliumPage />);
    expect(await cup()).toBeInTheDocument();
    for (const name of [H.view_chart, H.view_share]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Four in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    await says(fill(S.start, { temp: "1.60", share: "84", left: "5.3" }));
    expect(screen.getByText(fill(H.scene.speed, { v: "35" }))).toBeInTheDocument();
    expect(screen.getByText(fill(H.scene.film, { nm: "24" }))).toBeInTheDocument();
  });

  it("sinks hour by hour until the cup is empty after the sixth press", async () => {
    renderWithProviders(<HeliumPage />);
    await cup();
    press(H.play.hour);
    await says(fill(S.creeping, { hours: "1.0", level: "35.4", left: "4.3" }));
    for (let i = 0; i < 5; i += 1) press(H.play.hour);
    await says(S.empty);
    expect(screen.getByText(H.scene.empty)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: H.play.hour })).toBeDisabled();
  });

  it("creeps no more once it is warmer than 2.18 K, and on when cooled", async () => {
    renderWithProviders(<HeliumPage />);
    await cup();
    press(H.play.warm);
    press(H.play.hour);
    await says(fill(S.warm, { temp: "2.50", hours: "1.0", level: "45.0" }));
    expect(screen.getByText(H.scene.still)).toBeInTheDocument();
    expect(screen.getByText(H.play.only_friction)).toBeInTheDocument();
    press(H.play.cool);
    await says(fill(S.creeping, { hours: "1.0", level: "45.0", left: "5.3" }));
  });

  it("fills a wider cup again, which takes three times as long", async () => {
    renderWithProviders(<HeliumPage />);
    await cup();
    press(H.play.hour);
    setSlider(H.play.inside, "30");
    await says(fill(S.start, { temp: "1.60", share: "84", left: "15.9" }));
  });

  it("sets up the check cases, the level where the case has it", async () => {
    renderWithProviders(<HeliumPage />);
    await cup();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    await waitFor(() => expect(sliderText(H.play.temp)).toMatch(/^1\.65/));
    await says(fill(S.start, { temp: "1.65", share: "81", left: "1.3" }));
    expect(screen.getByText(fill(H.scene.level, { mm: "28" }))).toBeInTheDocument();
  });

  it("previews the cup, no controls", async () => {
    renderWithProviders(<HeliumPreview paused />);
    expect(await cup()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

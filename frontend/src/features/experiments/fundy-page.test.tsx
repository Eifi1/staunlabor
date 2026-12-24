/**
 * The page of the bay that swings with the tide against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; the quarter wave and the bay without its gulf;
 * the tide that comes once a day; a bay whose quarter wave is longer than the slider; the check cases' "Set it up"; and
 * the preview.
 *
 * Read for a reader who asked for reduced motion, so the water stands still.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { FundyPage, FundyPreview } from "./fundy-page";

const X = E.fundy;
const S = X.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent)
    .join(" ");
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
/** Types `value` into a slider's number. */
const typeIn = (name: string, unit: string, value: string) => {
  const box = screen.getByRole("textbox", { name: `${name} (${unit})` });
  act(() => fireEvent.change(box, { target: { value } }));
  act(() => fireEvent.blur(box));
};
const scene = () => screen.findByRole("img", { name: X.view_bay });

beforeEach(() => {
  mockExperiments();
  // jsdom has no matchMedia; here it answers as a reader's browser who asked for reduced motion.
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

describe("the bay that swings with the tide", () => {
  it("draws the bay, the curve and the three bays, every equation explained", async () => {
    renderWithProviders(<FundyPage />);
    await scene();
    for (const name of [X.view_chart, X.view_three]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Five in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(13);
    expect(status()).toContain(fill(S.swing, { head: "5.0", own: "13.3", tide: "12.4" }));
    expect(status()).toContain(fill(S.long, { km: "25" }));
    expect(screen.getByRole("button", { name: X.play.to_fundy })).toBeDisabled();
  });

  it("raises the tide most at a quarter of the wave, and little without the gulf", async () => {
    renderWithProviders(<FundyPage />);
    await scene();
    press(X.play.to_quarter);
    expect(sliderText(X.play.length)).toMatch(/^350\b/);
    expect(status()).toContain(fill(S.swing, { head: "6.8", own: "12.4", tide: "12.4" }));
    expect(status()).toContain(S.fits);
    expect(screen.getByRole("button", { name: X.play.to_quarter })).toBeDisabled();
    press(X.play.to_alone);
    expect(status()).toContain(fill(S.swing, { head: "2.4", own: "9.0", tide: "12.4" }));
    expect(status()).toContain(fill(S.short, { km: "95" }));
    press(X.play.to_fundy);
    expect(status()).toContain(fill(S.long, { km: "25" }));
  });

  it("hardly raises the tide that comes once a day, and offers no quarter wave longer than the slider", async () => {
    renderWithProviders(<FundyPage />);
    await scene();
    act(() => fireEvent.click(screen.getByRole("radio", { name: X.play.once })));
    expect(status()).toContain(fill(S.swing, { head: "1.5", own: "13.3", tide: "23.9" }));
    expect(screen.getByRole("button", { name: X.play.to_quarter })).toBeEnabled();
    typeIn(X.play.depth, "m", "200");
    expect(screen.getByRole("button", { name: X.play.to_quarter })).toBeDisabled();
  });

  it("sets up Lake Geneva and the bay with little friction", async () => {
    renderWithProviders(<FundyPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[2]));
    expect(sliderText(X.play.length)).toMatch(/^73\b/);
    expect(sliderText(X.play.depth)).toMatch(/^153\b/);
    act(() => fireEvent.click(buttons[3]));
    expect(sliderText(X.play.fade)).toMatch(/^60\b/);
    act(() => fireEvent.click(buttons[5]));
    expect(screen.getByRole("radio", { name: X.play.once })).toBeChecked();
  });

  it("previews the swinging bay, no controls", async () => {
    renderWithProviders(<FundyPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

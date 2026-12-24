/**
 * The page of the river that winds against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; the years leapt over to the first loops cut off;
 * a new setting that begins again; even bends that grow or fade; the check cases' "Set it up"; and the preview.
 *
 * Read for a reader who asked for reduced motion, so the years pass only by the button.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { MeanderPage, MeanderPreview } from "./meander-page";

const X = E.meander;
const S = X.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const LEAP = fill(X.play.leap, { years: "50" });
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent)
    .join(" ");
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
/** Types `value` into a slider's number. */
const typeIn = (name: string, value: string) => {
  const box = screen.getByRole("textbox", { name });
  act(() => fireEvent.change(box, { target: { value } }));
  act(() => fireEvent.blur(box));
};
const scene = () => screen.findByRole("img", { name: X.view_river });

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

describe("the river that winds", () => {
  it("draws the river, its length and the growth of its bends, every equation explained", async () => {
    renderWithProviders(<MeanderPage />);
    await scene();
    for (const name of [X.view_chart, X.view_growth]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Five in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(13);
    expect(status()).toContain(fill(S.straight, { years: "0" }));
  });

  it("leaps over the years: to meanders, to loops cut off and to the end", { timeout: 60_000 }, async () => {
    renderWithProviders(<MeanderPage />);
    await scene();
    press(LEAP);
    expect(status()).toContain(fill(S.curved, { years: "50", times: "1.07" }));
    press(LEAP);
    expect(status()).toContain(fill(S.meandering, { years: "100", times: "2.14" }));
    press(LEAP);
    expect(status()).toContain(fill(S.cut_many, { count: "2" }));
    for (let k = 0; k < 3; k += 1) press(LEAP);
    expect(status()).toContain(fill(S.cut_many, { count: "9" }));
    expect(screen.getByRole("button", { name: LEAP })).toBeDisabled();
    // A new setting is a new river.
    pick(X.play.start_crooked);
    expect(screen.getByRole("button", { name: LEAP })).toBeEnabled();
    expect(status()).not.toContain(fill(S.cut_many, { count: "9" }));
  });

  it("lets five even bends grow and twelve fade", async () => {
    renderWithProviders(<MeanderPage />);
    await scene();
    expect(screen.queryByRole("slider", { name: new RegExp(X.play.bends) })).not.toBeInTheDocument();
    pick(X.play.start_even);
    expect(status()).toContain(fill(S.even_grow, { length: "2,400", percent: "5.5" }));
    typeIn(X.play.bends, "12");
    expect(status()).toContain(fill(S.even_fade, { length: "1,000", percent: "15.9" }));
  });

  it("sets up the sine curve and the bends after twenty years", async () => {
    renderWithProviders(<MeanderPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[2]));
    expect(sliderText(X.play.size)).toMatch(/^382\b/);
    expect(status()).toContain(fill(S.curved, { years: "0", times: "1.22" }));
    act(() => fireEvent.click(buttons[3]));
    expect(sliderText(X.play.size)).toMatch(/^5\b/);
    expect(status()).toContain(fill(S.straight, { years: "20" }));
  });

  it("previews the river, no controls", async () => {
    renderWithProviders(<MeanderPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

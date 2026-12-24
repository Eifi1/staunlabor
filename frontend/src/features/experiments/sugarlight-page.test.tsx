/**
 * The page of sugar turning the light against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the drawings, every equation explained; the turn to
 * the right and, with the mirror molecules, to the left; half and half and pure water, which
 * turn nothing; one colour instead of white; another sugar and what of it dissolves; the
 * check cases' "Set it up"; the filter turning; and the preview.
 *
 * Read for a reader who asked for reduced motion, so the filter stands until Start is
 * pressed.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { SugarlightPage, SugarlightPreview } from "./sugarlight-page";

const X = E.sugarlight;
const P = X.play;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent)
    .find((text) => text?.includes("lamp") || text?.includes("whole length"));
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const scene = () => screen.findByRole("img", { name: X.view_tube });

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

describe("sugar turns the light", () => {
  it("draws the tube, the turn, the three tubes and the curve, every equation explained", async () => {
    renderWithProviders(<SugarlightPage />);
    await scene();
    for (const name of [X.view_turn, X.view_hands, X.view_dispersion]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // Four in the model, three in how it is computed, six check cases.
    expect(legends()).toHaveLength(13);
    expect(status()).toBe(fill(P.status.right_white, { red: "286", blue: "579" }));
  });

  it("turns the other way with the mirror molecules, and not at all with half of each or none", async () => {
    renderWithProviders(<SugarlightPage />);
    await scene();
    press(P.mirror);
    await waitFor(() => expect(status()).toBe(fill(P.status.left_white, { red: "286", blue: "579" })));
    setSlider(P.mirror_percent, "50");
    await waitFor(() => expect(status()).toBe(P.status.even));
    expect(screen.getAllByText(P.no_stripes)).toHaveLength(2);
    expect(screen.getByRole("button", { name: P.mirror })).toBeDisabled();
    // Hardly out of balance, in a thin and short tube: a small turn, not "0°".
    setSlider(P.mirror_percent, "49");
    setSlider(P.g_per_100ml, "1");
    setSlider(P.cm, "10");
    await waitFor(() => expect(status()).toBe(fill(P.status.right_white, { red: "0.011", blue: "0.023" })));
    setSlider(P.g_per_100ml, "0");
    await waitFor(() => expect(status()).toBe(P.status.water));
  });

  it("shows one colour's turn alone, and puts in no more of a sugar than dissolves", async () => {
    renderWithProviders(<SugarlightPage />);
    await scene();
    pick(P.light_red);
    await waitFor(() => expect(status()).toBe(fill(P.status.right_line, { red: "286" })));
    expect(screen.queryByText(fill(P.turn_tile, { nm: "457" }))).not.toBeInTheDocument();
    setSlider(P.g_per_100ml, "80");
    pick(P.sugar_grape);
    await waitFor(() => expect(sliderText(P.g_per_100ml)).toMatch(/^45\b/));
    pick(P.sugar_fruit);
    await waitFor(() => expect(status()).toMatch(/to the left/));
  });

  it("sets up the check cases: the sugar scale, and the mixture with mirror molecules", async () => {
    renderWithProviders(<SugarlightPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    await waitFor(() => expect(status()).toBe(fill(P.status.right_line, { red: "41" })));
    expect(sliderText(P.cm)).toMatch(/^20\b/);
    act(() => fireEvent.click(buttons[5]));
    await waitFor(() => expect(sliderText(P.mirror_percent)).toMatch(/^30\b/));
    expect(sliderText(P.g_per_100ml)).toMatch(/^40\b/);
  });

  it("turns the filter once it is started, and starts over", async () => {
    renderWithProviders(<SugarlightPage />);
    await scene();
    expect(sliderText(P.filter_deg)).toMatch(/^0\b/);
    press("Start");
    await waitFor(() => expect(sliderText(P.filter_deg)).toMatch(/^1\d\d\b/), { timeout: 60_000 });
    press("Pause");
    press("Start again");
    await waitFor(() => expect(sliderText(P.filter_deg)).toMatch(/^0\b/));
    setSlider(P.eyepiece_deg, "0");
    await waitFor(() => expect(sliderText(P.eyepiece_deg)).toMatch(/^0\b/));
  }, 180_000);

  it("previews the tube, no controls", async () => {
    renderWithProviders(<SugarlightPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

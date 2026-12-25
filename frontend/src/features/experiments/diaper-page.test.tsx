/**
 * The gel's page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the drawings,
 * every equation explained; the glass turned over with nothing running out, half of it gone once salt is in, all held again
 * with more powder; a tight net; the check cases' "Set it up"; and the preview.
 *
 * For a reader who asked for reduced motion the glass is over at once, so no frame has to be waited for.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { DiaperPage, DiaperPreview } from "./diaper-page";

const X = E.diaper;
const S = X.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent)
    .join(" ");
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const scene = () => screen.findByRole("img", { name: X.view_glass });
const HALF_GONE = fill(S.over_free, { free: "97", held: "103" });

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

describe("the gel in the glass", () => {
  it("draws the glass, the net and the trick, every equation explained, all the water in the gel", async () => {
    renderWithProviders(<DiaperPage />);
    await scene();
    expect(screen.getByRole("img", { name: X.view_net })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_trick })).toBeInTheDocument();
    // Five in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(13);
    expect(status()).toContain(fill(S.up_held, { water: "200" }));
  });

  it("holds all of the pure water upside down, and loses half of it to salt", async () => {
    renderWithProviders(<DiaperPage />);
    await scene();
    press(X.play.turn);
    expect(status()).toContain(fill(S.over_held, { water: "200" }));
    press(X.play.add_salt);
    expect(sliderText(X.play.salt)).toMatch(/^9\b/);
    expect(status()).toContain(HALF_GONE);
    press(X.play.unsalt);
    expect(status()).toContain(fill(S.over_held, { water: "200" }));
    press(X.play.upright);
    expect(status()).toContain(fill(S.up_held, { water: "200" }));
  });

  it("holds the salt water too with more powder, but not with a tight net", async () => {
    renderWithProviders(<DiaperPage />);
    await scene();
    press(X.play.add_salt);
    expect(status()).toContain(fill(S.up_free, { held: "103", free: "97" }));
    setSlider(X.play.powder, 5);
    expect(status()).toContain(fill(S.up_held, { water: "200" }));
    pick(X.gels.tight);
    expect(status()).not.toContain(fill(S.up_held, { water: "200" }));
  });

  it("sets the check cases up on their heads", async () => {
    renderWithProviders(<DiaperPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    expect(sliderText(X.play.salt)).toMatch(/^35\b/);
    expect(status()).toContain(fill(S.over_free, { free: "294", held: "6" }));
    act(() => fireEvent.click(buttons[5]));
    expect(status()).toContain(fill(S.over_held, { water: "200" }));
  });

  it("previews the glass, no controls", async () => {
    renderWithProviders(<DiaperPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

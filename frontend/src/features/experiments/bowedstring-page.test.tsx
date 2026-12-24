/**
 * The page of the bowed string against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`):
 * the drawings, every equation explained; too light, full and too hard by the buttons; a bow that only slides; a
 * light bow out of reach; the check cases' "Set it up"; and the preview.
 *
 * Read for a reader who asked for reduced motion, so the drawing stands still.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { BowedstringPage, BowedstringPreview } from "./bowedstring-page";

const X = E.bowedstring;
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
const scene = () => screen.findByRole("img", { name: X.view_string });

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

describe("the bow that sticks and slips", () => {
  it("draws the string, its speed, the limits and the trick, every equation explained", async () => {
    renderWithProviders(<BowedstringPage />);
    await scene();
    for (const name of [X.view_speed, X.view_trick]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    expect(screen.getByRole("group", { name: X.view_limits })).toBeInTheDocument();
    // Four in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    expect(status()).toContain(fill(S.one, { share: "90" }));
  });

  it("slips too often under a light bow, is rough under a heavy one, and full between", async () => {
    renderWithProviders(<BowedstringPage />);
    await scene();
    press(X.play.light);
    expect(status()).toContain(fill(S.several, { n: "5.0" }));
    expect(screen.getByRole("button", { name: X.play.light })).toBeDisabled();
    press(X.play.hard);
    expect(status()).toContain(S.rough);
    press(X.play.full);
    expect(status()).toContain(fill(S.one, { share: "90" }));
  });

  it("does not say the bow holds too little when a hard-pressed one lets the string slip twice a round", async () => {
    renderWithProviders(<BowedstringPage />);
    await scene();
    typeIn(X.play.speed, "cm/s", "2");
    typeIn(X.play.place, "%", "13");
    typeIn(X.play.force, "N", "0.18");
    expect(status()).toContain(fill(S.several_hard, { n: "2.0" }));
  });

  it("only slides under the lightest and fastest bow, where no lighter one is in reach", async () => {
    renderWithProviders(<BowedstringPage />);
    await scene();
    typeIn(X.play.speed, "cm/s", "20");
    typeIn(X.play.force, "N", "0.01");
    expect(status()).toContain(fill(S.sliding, { slips: "96" }));
  });

  it("greys out the light bow where the least force is below the slider's", async () => {
    renderWithProviders(<BowedstringPage />);
    await scene();
    typeIn(X.play.speed, "cm/s", "2");
    typeIn(X.play.place, "%", "18");
    expect(screen.getByRole("button", { name: X.play.light })).toBeDisabled();
    expect(screen.getByRole("button", { name: X.play.hard })).toBeEnabled();
  });

  it("sets up the check cases' bowing", async () => {
    renderWithProviders(<BowedstringPage />);
    await scene();
    press(X.play.hard);
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    expect(status()).toContain(fill(S.one, { share: "90" }));
    expect(sliderText(X.play.place)).toMatch(/^10\b/);
  });

  it("previews the string under the bow, no controls", async () => {
    renderWithProviders(<BowedstringPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

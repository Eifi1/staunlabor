/**
 * The page of the drum with a note against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; the head in a wall and without air; a blow, one in
 * the middle, a sound that is gone; the check cases' "Set it up"; the preview.
 *
 * Read for a reader who asked for reduced motion, so a blow stands still a tenth of a second later.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { TimpaniPage, TimpaniPreview } from "./timpani-page";

const X = E.timpani;
const S = X.play.status;
const KETTLE = "2 : 3.03 : 3.99 : 4.93 : 5.85";
const filled = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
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
const scene = () => screen.findByRole("img", { name: X.view_scene });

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

describe("the drum with a note", () => {
  it("draws the drum, its tones and the air, every equation explained", async () => {
    renderWithProviders(<TimpaniPage />);
    const drawing = await scene();
    for (const name of [X.view_series, X.view_trick]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Two in the model, three in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    expect(status()).toContain(filled(S.strongest, { parts: KETTLE, time: "0.00", hz: "147", name: X.swings["0"] }));
    for (const hz of ["147", "179", "272", "358", "442", "525"]) expect(drawing).toHaveTextContent(hz);
    // There is no sound in jsdom, so none can be turned on.
    expect(screen.getByRole("switch")).toBeDisabled();
  });

  it("moves the tones off their places in a wall and without air, where nothing can be struck", async () => {
    renderWithProviders(<TimpaniPage />);
    await scene();
    pick(X.play.surrounds.wall);
    expect(status()).toContain("2 : 2.94 : 3.85 : 4.74 : 5.61");
    pick(X.play.surrounds.none);
    expect(status()).toContain(filled(S.none, { parts: "2 : 2.68 : 3.33 : 3.96 : 4.58" }));
    expect(screen.getByRole("button", { name: X.play.strike })).toBeDisabled();
  });

  it("leaves the note a tenth of a second after the blow", async () => {
    renderWithProviders(<TimpaniPage />);
    await scene();
    press(X.play.strike);
    expect(sliderText(X.play.time)).toMatch(/^0\.10?\b/);
    expect(status()).toContain(filled(S.strongest, { parts: KETTLE, time: "0.10", hz: "272", name: X.swings["2"] }));
  });

  it("gives only the thud when struck in the middle, and says when all is gone", async () => {
    renderWithProviders(<TimpaniPage />);
    await scene();
    typeIn(`${X.play.strike_at} (cm)`, "0");
    expect(status()).toContain(filled(S.middle, { hz: "147", ring: "0.050" }));
    typeIn(`${X.play.strike_at} (cm)`, "1");
    typeIn(`${X.play.time} (s)`, "3");
    expect(status()).toContain(filled(S.gone, { parts: KETTLE, time: "3.00" }));
  });

  it("sets up the bare head", async () => {
    renderWithProviders(<TimpaniPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    expect(status()).toContain("2 : 2.68 : 3.33 : 3.96 : 4.58");
  });

  it("previews the drum, no controls", async () => {
    renderWithProviders(<TimpaniPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

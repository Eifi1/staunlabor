/**
 * The page of the names out of a hat against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the
 * drawings, every equation explained; the status line for each way a draw can end; few guests and very many; a new draw and a
 * hundred; the draw run guest by guest; a check case's "Set it up"; the preview.
 *
 * Read for a reader who asked for reduced motion; a draw stands whole until it is run, for everyone.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { draw, own, rounds, type Setup } from "./simulate/wrongpresent";
import { WrongpresentPage, WrongpresentPreview } from "./wrongpresent-page";

const X = E.wrongpresent;
const P = X.play;
const S = P.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const drawing = () => screen.findByRole("img", { name: X.view_draw });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
/** The page's own line: the kit's stat tiles have status regions of their own. Its hard spaces are kept. */
const status = () => screen.getAllByRole("status").find((element) => element.matches("p.text-primary"))?.textContent;
const english = (value: number, digits = 0) =>
  value.toLocaleString("en", { minimumFractionDigits: digits, maximumFractionDigits: digits });

/** The sentence a finished draw must end with, worked out from the port. */
function ends(setup: Setup): string {
  const found = own(draw(setup));
  const guests = english(setup.guests);
  if (found.length === 0) return fill(S.nobody, { guests });
  if (found.length === 1) return fill(S.one, { guests, who: english(found[0]) });
  return fill(S.several, { guests, own: english(found.length) });
}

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
  vi.restoreAllMocks();
});

describe("names out of a hat", () => {
  it("draws the guests and both charts, every equation explained, and starts with two who drew themselves", async () => {
    renderWithProviders(<WrongpresentPage />);
    await drawing();
    for (const name of [X.view_chart, X.view_guests]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Four in the model, one in how it is computed, one in the trick, six check cases.
    expect(legends()).toHaveLength(12);
    expect(status()).toBe(fill(S.several, { guests: "12", own: "2" }));
  });

  it("says how a draw ended: nobody, one and several", async () => {
    // The seed before the one drawn: 1707 has nobody, 1710 number 8 alone, 1712 three guests.
    const random = vi.spyOn(Math, "random");
    renderWithProviders(<WrongpresentPage />);
    await drawing();
    for (const [seed, line] of [
      [1707, fill(S.nobody, { guests: "12" })],
      [1710, fill(S.one, { guests: "12", who: "8" })],
      [1712, fill(S.several, { guests: "12", own: "3" })],
    ] as const) {
      random.mockReturnValue((seed - 1) / 2 ** 32);
      press(P.again);
      expect(status()).toBe(line);
    }
  });

  it("takes two guests and ten thousand, whose numbers no longer stand in the drawing", async () => {
    renderWithProviders(<WrongpresentPage />);
    await drawing();
    expect(screen.getByText(P.caption_numbers)).toBeInTheDocument();
    // The track is logarithmic, from naught to one.
    setSlider(P.guests, 0);
    expect(status()).toBe(ends({ guests: 2, seed: 1706 }));
    setSlider(P.guests, 1);
    expect(status()).toBe(ends({ guests: 10_000, seed: 1706 }));
    expect(screen.getByText(P.caption_dots)).toBeInTheDocument();
  });

  it("moves by a whole guest where a step of the slider is less than one", async () => {
    renderWithProviders(<WrongpresentPage />);
    await drawing();
    const slider = screen.getByRole<HTMLInputElement>("slider", { name: P.guests });
    setSlider(P.guests, Number(slider.value) + 0.001);
    expect(status()).toBe(ends({ guests: 13, seed: 1706 }));
  });

  it("counts a hundred draws, and forgets them with another number of guests", async () => {
    vi.spyOn(Math, "random").mockReturnValue(0);
    renderWithProviders(<WrongpresentPage />);
    await drawing();
    press(fill(P.series, { rounds: "100" }));
    const found = rounds({ guests: 12, seed: 0 }, 100);
    const line = fill(P.tally, {
      worked: String(found.filter((count) => count === 0).length),
      made: "100",
      average: english(found.reduce((sum, count) => sum + count, 0) / 100, 2),
    });
    expect(screen.getByText(line)).toBeInTheDocument();
    expect(status()).toBe(ends({ guests: 12, seed: 100 }));
    setSlider(P.guests, 1);
    expect(screen.queryByText(line)).not.toBeInTheDocument();
  });

  it("lets the guests draw one after another when asked, and holds", async () => {
    renderWithProviders(<WrongpresentPage />);
    await drawing();
    press(PLAY.start);
    expect(status()).toMatch(/of 12 guests have drawn/);
    press(PLAY.pause);
    expect(status()).toMatch(/of 12 guests have drawn/);
  });

  it("sets up a case's guests", async () => {
    renderWithProviders(<WrongpresentPage />);
    await drawing();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[2]));
    expect(status()).toBe(ends({ guests: 7, seed: 1706 }));
  });

  it("previews the draw, no controls", async () => {
    renderWithProviders(<WrongpresentPreview paused />);
    expect(await drawing()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

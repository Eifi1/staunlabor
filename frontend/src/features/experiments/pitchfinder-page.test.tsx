/**
 * The page of the tuner against a mocked engine whose defaults are the real
 * engine's (`src/test/experiments.ts`): the sound and its copy, the match and
 * the trick, every equation explained; the reader's shift and the button that
 * makes it fit; a tuner too easily content and one that wants only the best;
 * another string and another hiss; the check cases' "Set it up"; no sound in
 * the test's browser; and the preview.
 *
 * What the status says is filled in here with the port's figures, whose
 * agreement with the engine `simulate.test.ts` holds.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { formatNumber } from "@/shared/lib/format";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { PitchfinderPage, PitchfinderPreview } from "./pitchfinder-page";
import { signed } from "./pitchfinder-views";
import { figures, type Setup } from "./simulate/pitchfinder";
import { useTried } from "./tried";

const X = E.pitchfinder;
const P = X.play;
const START: Setup = {
  key: 25,
  cents: 0,
  sound: "octave",
  hiss_pct: 10,
  seed: 1,
  enough_pct: 90,
  shift_ms: 3,
};
const NAMES = X.notes.split(" ");
const name = (key: number) => `${NAMES[(key + 8) % 12]}${Math.floor((key + 8) / 12)}`;
const plain = (text: string | null | undefined) => (text ?? "").replace(/\u00a0/g, " ");

/** The status line of a setting, with plain spaces for the hard ones. */
function line(change: Partial<Setup> = {}): string {
  const setup = { ...START, ...change };
  const shown = figures(setup);
  const values: Record<string, string> = {
    note: name(shown.key),
    played: name(setup.key),
    cents: signed(shown.cents, "en"),
    truth: signed(setup.cents, "en"),
    ms: formatNumber(shown.found_ms, 2, "en"),
    match: formatNumber(100 * shown.found_match, 0, "en"),
    periods: formatNumber(shown.periods, 0, "en"),
  };
  return plain(
    Object.entries(values).reduce(
      (text, [key, value]) => text.replaceAll(`{{${key}}}`, value),
      P.status[shown.verdict] as string,
    ),
  );
}
const says = (change: Partial<Setup> = {}) =>
  waitFor(() =>
    expect(screen.getAllByRole("status").map((element) => plain(element.textContent))).toContain(line(change)),
  );
const view = () => screen.findByRole("img", { name: X.view });
const press = (element: HTMLElement) => act(() => fireEvent.click(element));

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

describe("the tuner that shifts a sound against itself", () => {
  it("draws the sound, the match and the trick, every equation explained, and names the string", async () => {
    renderWithProviders(<PitchfinderPage />);
    expect(await view()).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_match })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_trick })).toBeInTheDocument();
    // Five in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    await says();
    expect(line()).toContain("A2");
  });

  it("puts the reader's copy where the tuner puts it", async () => {
    renderWithProviders(<PitchfinderPage />);
    await view();
    expect(sliderText(P.shift)).toContain("3.00");
    press(screen.getByRole("button", { name: P.snap }));
    expect(sliderText(P.shift)).toContain("9.09");
  });

  it("goes an octave too high when half a vibration is good enough", async () => {
    renderWithProviders(<PitchfinderPage />);
    await view();
    setSlider(P.enough, 80);
    await says({ enough_pct: 80 });
    expect(line({ enough_pct: 80 })).toContain("A3 instead of A2");
  });

  it("guesses when only the highest peak will do, and another hiss changes its mind", async () => {
    renderWithProviders(<PitchfinderPage />);
    await view();
    setSlider(P.enough, 100);
    await says({ enough_pct: 100 });
    press(screen.getByRole("button", { name: P.fresh }));
    await says({ enough_pct: 100, seed: 2 });
    expect(line({ enough_pct: 100, seed: 2 })).toContain("2 vibrations instead of one");
  });

  it("follows the string, its sound and its tuning, and has no other hiss where there is none", async () => {
    renderWithProviders(<PitchfinderPage />);
    await view();
    press(screen.getByRole("radio", { name: "E4" }));
    press(screen.getByRole("radio", { name: P.sound_missing }));
    setSlider(P.cents, -20);
    await says({ key: 44, sound: "missing", cents: -20 });
    setSlider(P.hiss, 0);
    await says({ key: 44, sound: "missing", cents: -20, hiss_pct: 0 });
    expect(screen.getByRole("button", { name: P.fresh })).toBeDisabled();
    expect(screen.getByRole("switch", { name: E.play.sound })).toBeDisabled();
  });

  it("sets up every check case, the copy in place", async () => {
    renderWithProviders(<PitchfinderPage />);
    await view();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    press(buttons[2]);
    await says({ hiss_pct: 0, enough_pct: 80 });
    expect(sliderText(P.shift)).toContain("4.54");
    press(buttons[4]);
    await says({ key: 30, sound: "full", hiss_pct: 0, enough_pct: 100 });
    expect(sliderText(P.shift)).toContain("13.62");
  });

  it("previews the copy in place, no controls", async () => {
    renderWithProviders(<PitchfinderPreview paused />);
    expect(await view()).toBeInTheDocument();
    expect(screen.getByText("A2")).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

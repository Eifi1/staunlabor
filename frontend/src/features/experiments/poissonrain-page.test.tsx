/**
 * The page of chance's clumps against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the
 * drawings, every equation explained; the first year; spread out no week is crowded; few and many accidents; a new year; the
 * year going by; a check case's "Set it up"; the preview.
 *
 * Read for a reader who asked for reduced motion, for whom the year is whole at once, so no frame has to be waited for.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { PoissonrainPage, PoissonrainPreview } from "./poissonrain-page";
import { figures, year, type Setup } from "./simulate/poissonrain";

const X = E.poissonrain;
const S = X.play.status;
const START: Setup = { accidents: 52, way: "chance", seed: 1946 };
const fill = (line: string, values: Record<string, string | number>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, String(value)), line);
/** The line's first sentence for a whole year of `setup`. */
const whole = (setup: Setup) => {
  const { accidents, empty, busiest } = figures(setup, year(setup), 52);
  return fill(S.year, { week: 52, accidents, empty, busiest });
};
const drawing = () => screen.findByRole("img", { name: X.view_year });
/** The page's own line among the status regions (the stat tiles have empty ones), its hard spaces kept. */
const says = (line: string) =>
  waitFor(() => expect(screen.getAllByRole("status").map((element) => element.textContent)).toContain(line));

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
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("chance's clumps", () => {
  it("shows a whole year with four crowded weeks, every equation explained", async () => {
    renderWithProviders(<PoissonrainPage />);
    await drawing();
    for (const name of [X.view_tally, X.view_fields, X.view_london]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // One in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(9);
    await says(
      `${fill(S.year, { week: 52, accidents: 52, empty: 23, busiest: 4 })} ${fill(S.share, { share: "64.5" })}`,
    );
  });

  it("has one accident in every week once they are spread out", async () => {
    renderWithProviders(<PoissonrainPage />);
    await drawing();
    act(() => fireEvent.click(screen.getByRole("radio", { name: X.play.way_spread })));
    await says(`${fill(S.year, { week: 52, accidents: 52, empty: 0, busiest: 1 })} ${S.spread}`);
  });

  it("says when chance hardly could do otherwise", async () => {
    renderWithProviders(<PoissonrainPage />);
    await drawing();
    // Five accidents, each in a week of its own: some week must have one.
    setSlider(X.play.accidents, 5);
    await says(`${whole({ ...START, accidents: 5 })} ${S.always}`);
    // Three a week: seven in the fullest, as in most such years.
    setSlider(X.play.accidents, 156);
    await says(`${whole({ ...START, accidents: 156 })} ${fill(S.share, { share: "85.5" })}`);
  });

  it("draws a new year, and lets it stand whole for a reader without motion", async () => {
    vi.spyOn(Math, "random").mockReturnValue(0.5);
    renderWithProviders(<PoissonrainPage />);
    await drawing();
    act(() => fireEvent.click(screen.getByRole("button", { name: X.play.again })));
    const line = whole({ ...START, seed: 2_147_483_648 });
    const stands = () => screen.getAllByRole("status").some((element) => element.textContent?.startsWith(line));
    await waitFor(() => expect(stands()).toBe(true));
    act(() => fireEvent.click(screen.getByRole("button", { name: PLAY.start })));
    expect(stands()).toBe(true);
  });

  it("sets up three a week, and offers no button where nothing is to be set", async () => {
    renderWithProviders(<PoissonrainPage />);
    await drawing();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    // Six cases, the two on London without a setting.
    expect(buttons).toHaveLength(4);
    act(() => fireEvent.click(buttons[0]));
    await waitFor(() => expect(sliderText(X.play.accidents)).toMatch(/^156\b/));
  });

  it("previews the year, no controls", async () => {
    renderWithProviders(<PoissonrainPreview paused />);
    expect(await drawing()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

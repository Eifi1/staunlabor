/**
 * The page of the elements for the blink of an eye against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; the first search; element 119, of which none is seen; an
 * empty search; a new one; the days going by; a check case's "Set it up"; the preview.
 *
 * Read for a reader who asked for reduced motion, for whom the search is whole at once, so no frame has to be waited for.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { formatNumber } from "@/shared/lib/format";
import { arrivals, figures, type Setup } from "./simulate/superheavy";
import { SuperheavyPage, SuperheavyPreview } from "./superheavy-page";

const X = E.superheavy;
const S = X.play.status;
const START: Setup = { element: "oganesson", beam: 4, days: 100, seed: 2006 };
const fill = (line: string, values: Record<string, string | number>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, String(value)), line);
const drawing = () => screen.findByRole("img", { name: X.view_search });
/** Whether one of the status regions (the stat tiles have empty ones) begins with `line`, its hard spaces kept. */
const says = (line: string) =>
  waitFor(() =>
    expect(screen.getAllByRole("status").some((element) => element.textContent?.startsWith(line))).toBe(true),
  );
/** The line of a whole search that has seen atoms, up to the last one's life. */
const whole = (setup: Setup) => {
  const line = S.seen.slice(0, S.seen.indexOf("{{life}}"));
  const expected = formatNumber(figures(setup, setup.days).expected, 1, "en");
  return fill(line, { days: setup.days, seen: formatNumber(arrivals(setup).length, 0, "en"), expected });
};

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

describe("elements for the blink of an eye", () => {
  it("shows a whole search with five atoms, every equation explained", async () => {
    renderWithProviders(<SuperheavyPage />);
    await drawing();
    for (const name of [X.view_chain, X.view_island]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // Two in the model, two in how it is computed, five check cases.
    expect(legends()).toHaveLength(9);
    await says(fill(S.seen, { days: 100, seen: 5, expected: "5.0", life: "1.5\u00a0ms" }));
  });

  it("never shows an atom of element 119", async () => {
    renderWithProviders(<SuperheavyPage />);
    await drawing();
    act(() => fireEvent.click(screen.getByRole("radio", { name: X.play.element_unknown })));
    await says(fill(S.unknown, { days: 100, expected: "1.1" }));
    expect(screen.getByText(X.chain.unknown)).toBeInTheDocument();
  });

  it("says how often a search stays empty when no atom has come", async () => {
    renderWithProviders(<SuperheavyPage />);
    await drawing();
    act(() => fireEvent.click(screen.getByRole("radio", { name: X.play.element_nihonium })));
    setSlider(X.play.days, 10);
    setSlider(X.play.beam, 1);
    const setup: Setup = { ...START, element: "nihonium", beam: 1, days: 10 };
    expect(arrivals(setup)).toEqual([]);
    const share = formatNumber(100 * figures(setup, 10).none_share, 1, "en");
    await says(fill(S.none, { days: 10, share }));
    expect(screen.getByText(X.chain.empty)).toBeInTheDocument();
  });

  it("draws a new search, and lets it stand whole for a reader without motion", async () => {
    vi.spyOn(Math, "random").mockReturnValue(0.5);
    renderWithProviders(<SuperheavyPage />);
    await drawing();
    act(() => fireEvent.click(screen.getByRole("button", { name: X.play.again })));
    const line = whole({ ...START, seed: 2_147_483_648 });
    await says(line);
    act(() => fireEvent.click(screen.getByRole("button", { name: PLAY.start })));
    await says(line);
  });

  it("sets up moscovium's search from its check case", async () => {
    renderWithProviders(<SuperheavyPage />);
    await drawing();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(5);
    act(() => fireEvent.click(buttons[1]));
    await waitFor(() => expect(sliderText(X.play.beam)).toMatch(/^2\.5\b/));
    await says(whole({ ...START, element: "moscovium", beam: 2.5, days: 10 }));
  });

  it("previews the search, no controls", async () => {
    renderWithProviders(<SuperheavyPreview paused />);
    expect(await drawing()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

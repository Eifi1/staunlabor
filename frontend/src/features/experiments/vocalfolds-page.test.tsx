/**
 * The page of the vocal folds against the engine's defaults (`src/test/experiments.ts`): the drawings and every equation explained;
 * the tone at the start, with little breath, with locked edges and with the gap wide open; the check cases' "Set it up"; the run;
 * the sound greyed out where there is none; and the preview.
 *
 * But for the run the page is read for a reader who asked for reduced motion: the drawing then stands as it opened.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { useTried } from "./tried";
import { VocalfoldsPage, VocalfoldsPreview } from "./vocalfolds-page";

const V = E.vocalfolds;
const S = V.play.status;
const folds = () => screen.findByRole("img", { name: V.view_folds });
/** One of the page's status lines says it (the notice that nobody has checked it is one too). */
const says = (line: string) =>
  waitFor(() => expect(screen.getAllByRole("status").map((status) => status.textContent)).toContain(line));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const left = () => screen.getByTestId("fold-left").getAttribute("d");

function reduceMotion(reduced: boolean) {
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: reduced && query === "(prefers-reduced-motion: reduce)",
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  }));
}

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
  reduceMotion(true);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("how the vocal folds flutter", () => {
  it("draws the folds, both edges' way and the loop, every equation explained", async () => {
    renderWithProviders(<VocalfoldsPage />);
    await folds();
    for (const name of [V.view_trace, V.view_loop]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Two in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(9);
    await says(S.shut.replace("{{pitch}}", "136"));
  });

  it("falls silent with too little breath and sings with an open gap just above", async () => {
    renderWithProviders(<VocalfoldsPage />);
    await folds();
    setSlider(V.play.pressure, "2");
    await says(S.quiet.replace("{{needs}}", "2.35"));
    setSlider(V.play.pressure, "3");
    await says(S.open.replace("{{pitch}}", "128"));
  });

  it("falls silent with the edges locked, and has no loop then", async () => {
    renderWithProviders(<VocalfoldsPage />);
    await folds();
    expect(screen.queryByText(V.chart.none)).not.toBeInTheDocument();
    pick(V.play.locked);
    await says(S.locked);
    expect(screen.getByText(V.chart.none)).toBeInTheDocument();
    pick(V.play.free);
    await says(S.shut.replace("{{pitch}}", "136"));
  });

  it("breathes without a tone through a gap of 3 mm", async () => {
    renderWithProviders(<VocalfoldsPage />);
    await folds();
    setSlider(V.play.gap, "3");
    await says(S.quiet.replace("{{needs}}", "19.59"));
  });

  it("sets up the check cases", async () => {
    renderWithProviders(<VocalfoldsPage />);
    await folds();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[4]));
    await says(S.locked);
    act(() => fireEvent.click(buttons[5]));
    await says(S.shut.replace("{{pitch}}", "271"));
    expect(sliderText(V.play.tension)).toMatch(/^2/);
  });

  it("moves the folds where motion is welcome", async () => {
    reduceMotion(false);
    renderWithProviders(<VocalfoldsPage />);
    await folds();
    const first = left();
    await waitFor(() => expect(left()).not.toBe(first), { timeout: 60_000 });
  }, 180_000);

  it("greys the sound out where the browser has none", async () => {
    renderWithProviders(<VocalfoldsPage />);
    await folds();
    expect(screen.getByRole("switch", { name: E.play.sound })).toBeDisabled();
  });

  it("previews the folds, no controls", async () => {
    renderWithProviders(<VocalfoldsPreview paused />);
    expect(await folds()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

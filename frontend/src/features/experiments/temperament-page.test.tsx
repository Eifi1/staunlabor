/**
 * The page of the twelve fifths against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the circle, the bars, the beats and the
 * trick, every equation explained; each tuning's gap and the triad's errors in
 * the status; the fifths narrowed by hand and laid one by one; the check cases'
 * "Set it up"; no sound in the test's browser; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { TemperamentPage, TemperamentPreview } from "./temperament-page";
import { useTried } from "./tried";

const M = E.temperament;
const S = M.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const wide = (n: string) => fill(S.wide, { n });
const narrow = (n: string) => fill(S.narrow, { n });
const triad = (key: string, third: string, fifth: string) => fill(S.triad, { key, third, fifth });
const status = () => screen.getAllByRole("status").map((element) => element.textContent);
const says = (text: string) => waitFor(() => expect(status().some((line) => line?.includes(text))).toBe(true));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const circle = () => screen.findByRole("img", { name: M.view_circle });

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
  // Reduced motion: a press lays one fifth, and no frame has to be waited for.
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

describe("twelve fifths that do not meet", () => {
  it("draws the circle, the bars, the beats and the trick, every equation explained, and starts pure", async () => {
    renderWithProviders(<TemperamentPage />);
    expect(await circle()).toBeInTheDocument();
    for (const name of [M.view_bars, M.view_beats, M.view_trick]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // Five in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    await says(fill(S.over, { miss: "23.5", last: narrow("23.5") }));
    await says(triad("C", wide("21.5"), S.pure));
    expect(screen.getByText("+23.5 ct")).toBeInTheDocument();
  });

  it("puts the gap elsewhere with each tuning", async () => {
    renderWithProviders(<TemperamentPage />);
    await circle();
    pick(M.play.tuning_meantone);
    await says(fill(S.short, { miss: "41.1", last: wide("35.7") }));
    await says(triad("C", S.pure, narrow("5.4")));
    pick(M.play.tuning_werckmeister);
    await says(S.werckmeister);
    await says(triad("C", wide("3.9"), narrow("5.9")));
    expect(screen.queryByRole("slider", { name: M.play.narrowed })).not.toBeInTheDocument();
    pick(M.play.tuning_equal);
    await says(fill(S.closed, { t: "2.0" }));
    expect(screen.getByText(fill(M.bars.third_rate, { n: "10.4" }))).toBeInTheDocument();
    expect(screen.getByText(fill(M.bars.fifth_rate, { n: "0.9" }))).toBeInTheDocument();
  });

  it("names the wolf's key by its errors", async () => {
    renderWithProviders(<TemperamentPage />);
    await circle();
    pick(M.play.tuning_meantone);
    pick(M.notes.n11);
    await says(triad(M.notes.n11, wide("41.1"), wide("35.7")));
  });

  it("calls fifths narrowed by hand the reader's own", async () => {
    renderWithProviders(<TemperamentPage />);
    await circle();
    setSlider(M.play.narrowed, "3");
    await waitFor(() => expect(screen.getByRole("radio", { name: M.play.tuning_own })).toBeChecked());
    await says(fill(S.short, { miss: "12.5", last: wide("9.5") }));
  });

  it("lays the fifths one by one", async () => {
    renderWithProviders(<TemperamentPage />);
    await circle();
    const lay = screen.getByRole("button", { name: M.play.lay });
    act(() => fireEvent.click(lay));
    await says(fill(S.laying, { n: "1", octaves: "0.58" }));
    expect(screen.queryByText("+23.5 ct")).not.toBeInTheDocument();
    setSlider(M.play.laid, "11");
    await says(fill(S.laying, { n: "11", octaves: "6.43" }));
    act(() => fireEvent.click(lay));
    await says(fill(S.over, { miss: "23.5", last: narrow("23.5") }));
  });

  it("sets up the wolf and the third on C, and has no sound where the browser has none", async () => {
    renderWithProviders(<TemperamentPage />);
    await circle();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    await says(triad(M.notes.n11, wide("41.1"), wide("35.7")));
    expect(sliderText(M.play.narrowed)).toContain("5.38");
    act(() => fireEvent.click(buttons[3]));
    await says(S.werckmeister);
    expect(screen.getByRole("switch", { name: E.play.sound })).toBeDisabled();
    expect(screen.queryByRole("radio", { name: M.play.heard_pure })).not.toBeInTheDocument();
  });

  it("previews the circle alone, all twelve laid, no controls", async () => {
    renderWithProviders(<TemperamentPreview paused />);
    expect(await circle()).toBeInTheDocument();
    expect(screen.getByText("+23.5 ct")).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

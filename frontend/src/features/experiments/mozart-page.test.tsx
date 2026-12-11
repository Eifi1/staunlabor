/**
 * Mozart's dice game against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): waiting for the first throw, the count of
 * different waltzes held back, every equation explained; the throws as the
 * engine throws them from the same seed (`engine-cases.json`), a whole waltz
 * letting the answer out and its chance said, a new waltz and ten more taking
 * the next seeds, and the sound off until asked, where the browser has none.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, showAnswer } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { MozartPage } from "./mozart-page";
import cases from "./simulate/engine-cases.json";
import { useTried } from "./tried";

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

const P = E.mozart.play;
const fill = (text: string, values: Record<string, string | number>) =>
  Object.entries(values).reduce((out, [key, value]) => out.replaceAll(`{{${key}}}`, String(value)), text);
const caption = (waltz: number) => fill(P.caption, { waltz });
const batch = fill(P.batch_label, { n: 10 });

/** The engine's first waltz from the page's seed, 1787. */
const firstWaltz = () => {
  const run = cases.mozart.runs.find((r) => r.seed === 1787 && r.count === 16);
  expect(run).toBeDefined();
  return run!;
};

const status = (k: number) => {
  const run = firstWaltz();
  const t = run.throws[k - 1];
  return fill(k <= 8 ? P.status_first : P.status_second, {
    throw: k,
    a: t.first,
    b: t.second,
    sum: t.first + t.second,
    letter: "ABCDEFGH"[(k - 1) % 8],
    bar: run.waltz[k - 1],
  });
};

describe("Mozart's dice game", () => {
  it("waits for the first throw, holds back the count of waltzes, every equation explained", async () => {
    renderWithProviders(<MozartPage />);
    expect(await screen.findByRole("img", { name: E.mozart.view })).toBeInTheDocument();
    expect(screen.getByText(P.waiting)).toBeInTheDocument();
    expect(screen.getByText(caption(1))).toBeInTheDocument();
    expect(screen.queryByText(E.mozart.figures.different)).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: P.listen })).toBeDisabled();
    // Four in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    showAnswer();
    expect(screen.getByText(E.mozart.figures.different)).toBeInTheDocument();
  });

  it("throws the engine's dice one at a time, and a whole waltz lets the answer out", async () => {
    renderWithProviders(<MozartPage />);
    await screen.findByRole("img", { name: E.mozart.view });
    fireEvent.click(screen.getByRole("button", { name: P.one }));
    // The first throw: 6 and 4, a 10, bar 98 in column A of the first part.
    expect(screen.getByText(status(1))).toBeInTheDocument();
    expect(firstWaltz().waltz[0]).toBe(98);
    fireEvent.click(screen.getByRole("button", { name: P.one }));
    expect(screen.getByText(status(2))).toBeInTheDocument();
    expect(screen.queryByText(E.mozart.figures.different)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: P.all }));
    expect(screen.getByText(status(16))).toBeInTheDocument();
    expect(screen.getByText(E.mozart.figures.different)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: P.listen })).toBeEnabled();
    expect(screen.getByRole("button", { name: P.one })).toBeDisabled();
    expect(screen.getByText(/^Sixteen throws give exactly this waltz with the chance/)).toBeInTheDocument();
  });

  it("takes the next seed for a new waltz and ten more at a press", async () => {
    renderWithProviders(<MozartPage />);
    await screen.findByRole("img", { name: E.mozart.view });
    expect(screen.getByRole("button", { name: P.new })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: P.all }));
    fireEvent.click(screen.getByRole("button", { name: P.new }));
    expect(screen.getByText(caption(2))).toBeInTheDocument();
    expect(screen.getByText(P.waiting)).toBeInTheDocument();
    // Ten waltzes, the one begun among them: the eleventh is the one shown.
    fireEvent.click(screen.getByRole("button", { name: batch }));
    expect(screen.getByText(caption(11))).toBeInTheDocument();
    expect(screen.getByRole("button", { name: P.listen })).toBeEnabled();
  });

  it("keeps the sound off, and says so where the browser has none", async () => {
    renderWithProviders(<MozartPage />);
    await screen.findByRole("img", { name: E.mozart.view });
    const sound = screen.getByRole("switch", { name: E.play.sound });
    expect(sound).not.toBeChecked();
    expect(sound).toBeDisabled();
    expect(screen.getByText(E.play.no_sound)).toBeInTheDocument();
    expect(screen.queryByRole("slider", { name: P.volume })).not.toBeInTheDocument();
  });
});

/**
 * Thrown or made up? against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the rows, the charts and the trick's chart,
 * every equation explained, the reader's row empty and the answer held; a row
 * of ten written on the pad, a toss taken back, the answer out once the row is
 * full, the rule calling it made up; Schilling's two rows set up, five against
 * eight; the answer asked for, a new throw from the next seed; a thousand rows,
 * 807 with a run of six; and the preview. The thrown rows and their measures are
 * the port's (held to the engine by `simulate.test.ts`).
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, showAnswer, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { RunsPage, RunsPreview } from "./runs-page";
import { longestBelow, measure, throwRow } from "./simulate/runs";
import { useTried } from "./tried";

const R = E.runs;
const P = R.play;
const fill = (line: string, values: Record<string, string | number>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, String(value)), line);
/** The line under the rows. */
const status = () => screen.getAllByRole("status").find((s) => /toss|row/.test(s.textContent ?? ""))?.textContent;
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const rows = () => screen.findByRole("img", { name: R.view_rows });
/** A figure tile's text, found by its label. */
const tile = (label: string) => screen.getByText(label).closest(".\\@container")?.textContent ?? "";
const write = (row: string) => {
  for (const face of row) press(face === "H" ? P.heads : P.tails);
};

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

describe("thrown or made up?", () => {
  it("draws the rows, the charts and the trick, every equation explained, an empty row and the answer held", async () => {
    renderWithProviders(<RunsPage />);
    await rows();
    // Six in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(14);
    expect(status()).toBe(fill(P.left, { left: 100, tosses: 100 }));
    expect(sliderText(P.tosses)).toMatch(/^100\b/);
    expect(screen.queryByText(P.figures.mine_longest)).not.toBeInTheDocument();
    expect(screen.getByText(E.frame.held)).toBeInTheDocument();
    expect(tile(R.stand.six)).toContain("80.7");
    expect(screen.queryByText(R.stand.six_person)).not.toBeInTheDocument();
    expect(screen.getByText(R.sweet.numbers)).toBeInTheDocument();
  });

  it("writes a row of ten, takes a toss back, and lets the answer out once the row is full", async () => {
    renderWithProviders(<RunsPage />);
    await rows();
    setSlider(P.tosses, "10");
    await waitFor(() => expect(status()).toBe(fill(P.left, { left: 10, tosses: 10 })));
    write("HTHTHHTHH");
    press(P.undo);
    expect(status()).toBe(fill(P.left, { left: 2, tosses: 10 }));
    expect(screen.queryByText(P.figures.mine_longest)).not.toBeInTheDocument();
    write("TT");
    await waitFor(() => expect(status()).toBe(P.full));
    expect(screen.getByRole("button", { name: P.heads })).toBeDisabled();
    expect(tile(P.figures.mine_longest)).toContain("2");
    expect(tile(P.figures.mine_switches)).toContain("7");
    expect(screen.getByText(fill(P.verdict.mine_made, { run: 2 }))).toBeInTheDocument();
    const thrown = measure(throwRow(1990, 10));
    const verdict = thrown.longest >= 6 ? P.verdict.thrown_thrown : P.verdict.thrown_made;
    const misses = (100 * longestBelow(10, 5)).toFixed(1);
    expect(screen.getByText(fill(verdict, { run: thrown.longest, chance: misses, tosses: 10 }))).toBeInTheDocument();
    expect(
      screen.getByText(fill(P.verdict.switches, { switches: 7, pairs: 9, share: 78, person: 60 })),
    ).toBeInTheDocument();
    expect(screen.getByText(R.stand.six_person)).toBeInTheDocument();
  });

  it("sets up Schilling's two rows of 200: the made-up one runs five, the thrown one eight", async () => {
    renderWithProviders(<RunsPage />);
    await rows();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    await waitFor(() => expect(status()).toBe(P.full));
    expect(sliderText(P.tosses)).toMatch(/^200\b/);
    expect(screen.getByText(fill(P.verdict.mine_made, { run: 5 }))).toBeInTheDocument();
    expect(screen.getByText(fill(P.verdict.thrown_thrown, { run: 8 }))).toBeInTheDocument();
    expect(tile(P.figures.thrown_switches)).toContain("81");
    expect(tile(P.figures.mine_switches)).toContain("103");
  });

  it("shows the answer when asked, and throws anew from the next seed", async () => {
    renderWithProviders(<RunsPage />);
    await rows();
    act(showAnswer);
    expect(screen.getByText(P.verdict.empty)).toBeInTheDocument();
    expect(tile(P.figures.thrown_longest)).toContain(String(measure(throwRow(1990, 100)).longest));
    press(P.new_throw);
    const next = measure(throwRow(1991, 100));
    await waitFor(() => expect(tile(P.figures.thrown_switches)).toContain(String(next.switches)));
    expect(tile(P.figures.thrown_longest)).toContain(String(next.longest));
  });

  it("throws a thousand rows from the page's seed: 807 with a run of six or more", async () => {
    renderWithProviders(<RunsPage />);
    await rows();
    press(R.stand.run);
    await waitFor(() => expect(tile(R.stand.six_rows)).toContain("80.7"));
    expect(tile(R.stand.count)).toContain("1,000");
  });

  it("previews a thrown row written toss by toss, no controls", async () => {
    renderWithProviders(<RunsPreview paused />);
    expect(await screen.findByRole("img", { name: R.view_rows })).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

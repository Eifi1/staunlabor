/**
 * The standing sundial's page against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the dial and every equation explained,
 * the start on 21 June at noon by the clock, "True noon" on the longest day
 * and on 3 November, the "Now" button, a date chosen on the slider and the
 * check cases' "Set it up".
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { SundialPage } from "./sundial-page";
import { useTried } from "./tried";

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

afterEach(() => {
  vi.restoreAllMocks();
});

const S = E.sundial;

/** A status sentence as the page fills it in. */
const ahead = (read: string, clock: string, zone: string, lead: string) =>
  S.status.ahead
    .replace("{{read}}", read)
    .replace("{{clock}}", clock)
    .replace("{{zone}}", zone)
    .replace("{{lead}}", lead);

/** A figure tile's text, found by its label: the label and the value beside it. */
function tile(label: string): string {
  let node: HTMLElement | null = screen.getByText(label);
  while (node && !/\d/.test(node.textContent ?? "")) node = node.parentElement;
  return node?.textContent ?? "";
}

const shown = () => screen.findByRole("img", { name: S.view });

describe("the sundial you stand in", () => {
  it("shows the dial from above and the year's equation of time, every equation explained", async () => {
    renderWithProviders(<SundialPage />);
    expect(await shown()).toBeInTheDocument();
    expect(screen.getByText(S.model.numbers)).toBeInTheDocument();
    expect(screen.getByText(S.sweet.clock)).toBeInTheDocument();
    expect(screen.getByText(S.chart.eot_hint)).toBeInTheDocument();
    // Seven in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(14);
  });

  it("starts on 21 June at noon by the clock: the shadow reads 10:33, the clock 1 h 27 min ahead", async () => {
    renderWithProviders(<SundialPage />);
    await shown();
    expect(screen.getByText(ahead("10:33", "12:00", "CEST", "1 h 27 min"))).toBeInTheDocument();
    expect(screen.getByText("21 June 2026")).toBeInTheDocument();
    expect(tile(S.figures.true)).toMatch(/10:33/);
    expect(tile(S.figures.altitude)).toMatch(/60\.4/);
    expect(tile(S.figures.foot)).toMatch(/59/);
    // Nothing held: the readouts give no answer a button does not set.
    expect(screen.queryByRole("button", { name: E.frame.show })).not.toBeInTheDocument();
  });

  it("sets the clock to true noon: 13:27 summer time on the longest day, 12:09 on 3 November", async () => {
    renderWithProviders(<SundialPage />);
    await shown();
    fireEvent.click(screen.getByRole("button", { name: S.play.noon }));
    expect(await screen.findByText(ahead("12:00", "13:27", "CEST", "1 h 27 min"))).toBeInTheDocument();
    setSlider(S.play.date, 307);
    expect(await screen.findByText("3 November 2026")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: S.play.noon }));
    expect(await screen.findByText(ahead("12:00", "12:09", "CET", "9 min"))).toBeInTheDocument();
    expect(tile(S.figures.eot)).toMatch(/16\.4/);
  });

  it("goes to the Swiss date and clock of now on the button", async () => {
    vi.spyOn(Date, "now").mockReturnValue(Date.UTC(2026, 11, 15, 14, 30));
    renderWithProviders(<SundialPage />);
    await shown();
    fireEvent.click(screen.getByRole("button", { name: S.play.now }));
    expect(await screen.findByText("15 December 2026")).toBeInTheDocument();
    // The clock's slider and its tile.
    expect(screen.getAllByText("15:30 CET")).toHaveLength(2);
  });

  it("sets up the check cases: the equinox's moment, the Sun on the equator", async () => {
    renderWithProviders(<SundialPage />);
    await shown();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    fireEvent.click(buttons[2]);
    expect(await screen.findByText("20 March 2026")).toBeInTheDocument();
    expect(screen.getAllByText("15:46 CET")).toHaveLength(2);
    expect(tile(S.figures.declination)).toMatch(/0\.00/);
  });
});

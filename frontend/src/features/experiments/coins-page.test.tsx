/**
 * The coin sorter's page against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the track from above, the trick's
 * chart, every equation explained; a sweep throwing the coins onto the tray,
 * aluminium farthest and the steel coin held; one coin looked at closely; a
 * check case's "Set it up" slowing the magnet; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { CoinsPage, CoinsPreview } from "./coins-page";
import { useTried } from "./tried";

const C = E.coins;
const fill = (text: string, values: Record<string, string>) =>
  Object.entries(values).reduce((out, [key, value]) => out.replace(`{{${key}}}`, value), text);
const track = () => screen.findByRole("img", { name: C.play.view });

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

afterEach(() => {
  vi.useRealTimers();
});

async function sweep() {
  vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance"] });
  renderWithProviders(<CoinsPage />);
  await track();
  act(() => fireEvent.click(screen.getByRole("button", { name: C.play.go })));
  await act(async () => {
    vi.advanceTimersByTime(4000);
  });
}

describe("the coin sorter", () => {
  it("draws the track and the trick's chart, every equation explained, the coins waiting", async () => {
    renderWithProviders(<CoinsPage />);
    expect(await track()).toBeInTheDocument();
    // Five in the background, two in how it is computed, five check cases.
    expect(legends()).toHaveLength(12);
    expect(sliderText(C.play.sweep)).toMatch(/^10\.0\b/);
    expect(screen.getByText(C.play.phase.ready)).toBeInTheDocument();
    // Slow, aluminium 2.10 times copper, copper 1.11 times silver and 20.2 times cupronickel.
    expect(
      screen.getByText(fill(C.sweet.ratios, { aluminium: "2.10", silver: "1.11", cupronickel: "20.2" })),
    ).toBeInTheDocument();
    // Nothing thrown yet: no speeds, no chart against σ/ρ.
    expect(screen.queryByText(fill(C.play.lands, { cm: "88" }))).not.toBeInTheDocument();
    expect(screen.queryByText(fill(C.chart.caption, { v: "10.0" }))).not.toBeInTheDocument();
  });

  it("throws the coins onto the tray: aluminium farthest, 88 cm, silver short of copper, steel held", async () => {
    await sweep();
    expect(screen.getByText(fill(C.play.phase.done, { coin: C.metals.aluminium, cm: "88" }))).toBeInTheDocument();
    for (const [speed, cm] of [
      ["2.79", "88"],
      ["1.16", "32"],
      ["1.02", "28"],
      ["0.42", "8.6"],
      ["0.071", "1.4"],
    ]) {
      expect(screen.getAllByText(speed).length).toBeGreaterThan(0);
      expect(screen.getAllByText(fill(C.play.lands, { cm })).length).toBeGreaterThan(0);
    }
    expect(screen.getAllByText(C.play.pulled).length).toBeGreaterThan(0);
    expect(screen.getByText(fill(C.chart.caption, { v: "10.0" }))).toBeInTheDocument();
  });

  it("looks at one coin closely, and says of steel that the model does not hold for it", async () => {
    renderWithProviders(<CoinsPage />);
    await track();
    // Copper at the start: 5.15 g, w = 16.2 m/s, lifted with 34 times its weight.
    expect(screen.getByText("5.15")).toBeInTheDocument();
    expect(screen.getByText("16.2")).toBeInTheDocument();
    expect(screen.getByText("33.8")).toBeInTheDocument();
    act(() => fireEvent.click(screen.getByRole("radio", { name: C.metals.steel })));
    expect(await screen.findByText(C.card.steel)).toBeInTheDocument();
    act(() => fireEvent.click(screen.getByRole("radio", { name: C.metals.aluminium })));
    // Aluminium: 1.55 g, rising 1.24 mm during the pass.
    expect(await screen.findByText("1.55")).toBeInTheDocument();
    expect(screen.getByText("1.24")).toBeInTheDocument();
  });

  it("a faster sweep slows the good conductors: at 40 m/s brass passes copper", async () => {
    renderWithProviders(<CoinsPage />);
    await track();
    setSlider(C.play.sweep, "40");
    await waitFor(() => expect(sliderText(C.play.sweep)).toMatch(/^40\.0\b/));
    // The copper coin closely: 0.30 m/s after the pass; the brass coin 0.32.
    expect(screen.getByText("0.30")).toBeInTheDocument();
    act(() => fireEvent.click(screen.getByRole("radio", { name: C.metals.brass })));
    expect(await screen.findByText("0.32")).toBeInTheDocument();
  });

  it("sets up the slow case: the magnet at 5 m/s, the cupronickel coin closely", async () => {
    renderWithProviders(<CoinsPage />);
    await track();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(5);
    act(() => fireEvent.click(buttons[2]));
    await waitFor(() => expect(sliderText(C.play.sweep)).toMatch(/^5\.0\b/));
    expect(screen.getByRole("radio", { name: C.metals.cupronickel })).toBeChecked();
    expect(screen.getAllByText("0.071").length).toBeGreaterThan(0);
  });

  it("previews the track, no controls", async () => {
    renderWithProviders(<CoinsPreview paused />);
    expect(await track()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

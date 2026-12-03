/**
 * The hot-air organ's page against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the tube drawn with its grid three
 * quarters up and silent, the drive and the heater's power from the port as
 * the grid slides, the answer held back until the tube howls, the grid
 * switched cold, the check cases' "Set it up", the bounds the build keeps,
 * and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { RijkePage, RijkePreview } from "./rijke-page";
import { useTried } from "./tried";
import fixtures from "./test-fixtures.json";
import { figures, type Tube } from "./simulate/rijke";

const T = fixtures.defaults.rijke as Tube & { grid_m: number; warming_k: number };
const W = E.rijke;

const verdict = (lowest: string, highest: string, best: string) =>
  W.play.verdict.replace("{{lowest}}", lowest).replace("{{highest}}", highest).replace("{{best}}", best);

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

describe("the hot-air organ", () => {
  it("draws the tube with its grid three quarters up and silent, every equation explained", async () => {
    renderWithProviders(<RijkePage />);
    expect(await screen.findByRole("group", { name: W.view })).toBeInTheDocument();
    expect(sliderText(W.play.grid)).toMatch(/^60\.0\b/);
    expect(sliderText(W.play.warming)).toMatch(/^500\b/);
    expect(screen.getByRole("switch", { name: W.play.heat })).toBeChecked();
    // The swing dies there at 32.8 per second.
    expect(screen.getByText("−32.8")).toBeInTheDocument();
    // Three in what happens, four in how it is computed, one for each of the six check cases.
    expect(legends()).toHaveLength(13);
    expect(screen.getByText(W.model.numbers)).toBeInTheDocument();
    expect(screen.getAllByText("208.9").length).toBeGreaterThan(0);
  });

  it("makes the tube howl with the grid at 20 cm, at 1030 W, and tells where it howls", async () => {
    renderWithProviders(<RijkePage />);
    await screen.findByRole("group", { name: W.view });
    const answer = verdict("11.3", "30.0", "20.9");
    expect(screen.queryByText(answer)).not.toBeInTheDocument();
    // In the middle nothing drives it: the losses alone, 10 per second.
    setSlider(W.play.grid, "40");
    await waitFor(() => expect(screen.getByText("−10.0")).toBeInTheDocument());
    expect(screen.queryByText(answer)).not.toBeInTheDocument();
    setSlider(W.play.grid, "20");
    await waitFor(() => expect(sliderText(W.play.grid)).toMatch(/^20\.0\b/));
    expect(screen.getByText("3.2")).toBeInTheDocument();
    expect(screen.getByText("1,030")).toBeInTheDocument();
    expect(await screen.findByText(answer)).toBeInTheDocument();
    expect(screen.getByText(W.chart.caption.replace("{{warming}}", "500"))).toBeInTheDocument();
    const here = figures(T, 0.2, 500);
    expect(Math.round(here.onset_k ?? 0)).toBe(353);
    expect(Math.round(here.onset_w ?? 0)).toBe(678);
  });

  it("falls silent with the grid cold, and says so where no warming suffices", async () => {
    renderWithProviders(<RijkePage />);
    await screen.findByRole("group", { name: W.view });
    setSlider(W.play.grid, "20");
    await waitFor(() => expect(screen.getByText("3.2")).toBeInTheDocument());
    fireEvent.click(screen.getByRole("switch", { name: W.play.heat }));
    await waitFor(() => expect(screen.getByRole("switch", { name: W.play.heat })).not.toBeChecked());
    expect(screen.getByText("−10.0")).toBeInTheDocument();
    setSlider(W.play.warming, "300");
    await waitFor(() => expect(screen.getByText(W.play.verdict_none)).toBeInTheDocument());
  });

  it("sets up the warm-room case: the tube at 40 °C, the grid a quarter up and heated", async () => {
    renderWithProviders(<RijkePage />);
    await screen.findByRole("group", { name: W.view });
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    fireEvent.click(buttons[1]);
    await waitFor(() => expect(sliderText(W.change.air)).toMatch(/^40\b/));
    expect(sliderText(W.play.grid)).toMatch(/^20\.0\b/);
    expect(screen.getByRole("switch", { name: W.play.heat })).toBeChecked();
    expect(screen.getAllByText("215.9").length).toBeGreaterThan(0);
  });

  it("keeps the tube at least five times as long as it is wide", async () => {
    renderWithProviders(<RijkePage />);
    await screen.findByRole("group", { name: W.view });
    setSlider(W.change.length, "0.5");
    await waitFor(() => expect(sliderText(W.change.length)).toMatch(/^0\.50\b/));
    setSlider(W.change.diameter, "15");
    await waitFor(() => expect(sliderText(W.change.diameter)).toMatch(/^10\.0\b/));
  });

  it("previews the tube howling with its grid a quarter up, with no controls", async () => {
    renderWithProviders(<RijkePreview paused />);
    expect(await screen.findByRole("img", { name: W.view })).toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

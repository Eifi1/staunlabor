/**
 * The convection cells' page against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the layer drawn from the side and the
 * dish from above, still at 10 K; Rayleigh's number against its threshold;
 * the answer held back until the rolls have come; a thick oil out of the
 * plate's reach; the lid off; the check cases' "Set it up"; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { ConvectionPage, ConvectionPreview } from "./convection-page";
import { useTried } from "./tried";
import fixtures from "./test-fixtures.json";
import { figures, type Layer } from "./simulate/convection";

const L = fixtures.defaults.convection as Layer;
const W = E.convection;

const verdict = (critical: string, onset: string) =>
  W.play.verdict.replace("{{critical}}", critical).replace("{{onset}}", onset);

const frames = async (ms: number) => {
  await act(async () => {
    vi.advanceTimersByTime(ms);
  });
};

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("the convection cells", () => {
  it("draws the oil still at 10 K under the lid, its Rayleigh number 1071 against 1708, every equation explained", async () => {
    renderWithProviders(<ConvectionPage />);
    expect(await screen.findByRole("img", { name: W.view_side })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: W.view_top })).toBeInTheDocument();
    expect(sliderText(W.play.heating)).toMatch(/^10\.0\b/);
    const meter = screen.getByRole("meter", { name: W.play.meter });
    expect(meter).toHaveAttribute("aria-valuenow", "1071");
    expect(meter).toHaveAttribute("aria-valuemax", "3416");
    expect(screen.getByRole("switch", { name: W.change.lid })).toBeChecked();
    // Three in what happens, three in how it is computed, one for each of the six check cases.
    expect(legends()).toHaveLength(12);
    expect(screen.getByText(W.sweet.numbers)).toBeInTheDocument();
  });

  it("holds the answer back while the oil is still, and gives it once the rolls have come", async () => {
    vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance"] });
    renderWithProviders(<ConvectionPage />);
    await screen.findByRole("img", { name: W.view_side });
    const answer = verdict("1,708", "15.9");
    // Ten kelvin under the threshold: minutes of the oil's time, and nothing.
    await frames(3000);
    expect(screen.queryByText(answer)).not.toBeInTheDocument();
    // Forty per cent past it, a minute a second: the rolls come in some 3.6 s.
    setSlider(W.play.heating, "22.31");
    await frames(6000);
    expect(screen.getByText(answer)).toBeInTheDocument();
    expect(screen.getByText(W.chart.caption)).toBeInTheDocument();
    expect(figures({ ...L, heating_k: 22.31 }).final).toBeCloseTo(Math.sqrt(0.4), 3);
  }, 30000);

  it("keeps a thick oil 5 mm deep still: its threshold lies past the plate's 40 K", async () => {
    renderWithProviders(<ConvectionPage />);
    await screen.findByRole("img", { name: W.view_side });
    fireEvent.click(screen.getByRole("radio", { name: W.change.oils.thick }));
    const banner = W.play.out_of_reach.replace("{{onset}}", "163").replace("{{most}}", "40");
    expect(await screen.findByText(banner)).toBeInTheDocument();
  });

  it("warns past twice the threshold that the model is the rolls' law near it", async () => {
    renderWithProviders(<ConvectionPage />);
    await screen.findByRole("img", { name: W.view_side });
    // The thin oil moves at 1.2 K; at 10 K it is 8.2 times past.
    fireEvent.click(screen.getByRole("radio", { name: W.change.oils.thin }));
    expect(await screen.findByText(W.play.far.replace("{{times}}", "8.2"))).toBeInTheDocument();
  });

  it("takes the lid off: the threshold falls to 1101, and the surface's own pull is named", async () => {
    renderWithProviders(<ConvectionPage />);
    await screen.findByRole("img", { name: W.view_side });
    fireEvent.click(screen.getByRole("switch", { name: W.change.lid }));
    await waitFor(() => expect(screen.getByRole("switch", { name: W.change.lid })).not.toBeChecked());
    expect(screen.getByRole("meter", { name: W.play.meter })).toHaveAttribute("aria-valuemax", "2201");
    expect(screen.getByText(W.change.open)).toBeInTheDocument();
  });

  it("sets up the open case: the lid off, heated to its threshold of 10.27 K", async () => {
    renderWithProviders(<ConvectionPage />);
    await screen.findByRole("img", { name: W.view_side });
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    fireEvent.click(buttons[2]);
    await waitFor(() => expect(screen.getByRole("switch", { name: W.change.lid })).not.toBeChecked());
    await waitFor(() => expect(sliderText(W.play.heating)).toMatch(/^10\.3\b/));
  });

  it("sets up the root case under the lid it already has: 22.31 K, the oil still again", async () => {
    renderWithProviders(<ConvectionPage />);
    await screen.findByRole("img", { name: W.view_side });
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    fireEvent.click(buttons[5]);
    await waitFor(() => expect(sliderText(W.play.heating)).toMatch(/^22\.3\b/));
    expect(screen.getByRole("switch", { name: W.change.lid })).toBeChecked();
  });

  it("previews the layer and the dish with no controls", async () => {
    renderWithProviders(<ConvectionPreview paused />);
    expect(await screen.findByRole("img", { name: W.view_side })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: W.view_top })).toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

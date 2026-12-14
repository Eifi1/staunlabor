/**
 * The spikes in the ferrofluid against a mocked engine whose answer is the
 * real engine's (`src/test/experiments.ts`): the dish flat at 10 mT with the
 * onset and the spacing held back, the surface breaking up past the onset
 * and the spikes rising until the answer is out, a runny fluid still flat
 * where the viscous one spikes, the check cases' "Set it up", and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, showAnswer, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { FerrofluidPage, FerrofluidPreview } from "./ferrofluid-page";
import { useTried } from "./tried";

const F = E.ferrofluid;
const fill = (text: string, values: Record<string, string>) =>
  Object.entries(values).reduce((out, [key, value]) => out.replace(`{{${key}}}`, value), text);
const side = (field: string, height: string, spacing = "11.5") => fill(F.play.side_view, { field, height, spacing });
const growing = (short: string, long: string, fastest: string, rate: string) =>
  fill(F.play.growing, { short, long, fastest, rate });
const flat = () => screen.findByRole("img", { name: side("10.0", "0.0") });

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

describe("the spikes in the ferrofluid", () => {
  it("lies flat at 10 mT, the onset and the spacing held back, and explains every equation", async () => {
    renderWithProviders(<FerrofluidPage />);
    expect(await flat()).toBeInTheDocument();
    expect(screen.getByRole("img", { name: F.play.top_flat })).toBeInTheDocument();
    expect(screen.getByText(F.play.flat)).toBeInTheDocument();
    expect(sliderText(F.play.field)).toMatch(/^10\.0\b/);
    expect(screen.queryByText(F.figures.onset)).not.toBeInTheDocument();
    expect(screen.queryByText(F.numbers.onset)).not.toBeInTheDocument();
    expect(screen.getAllByText(E.frame.held).length).toBeGreaterThan(0);
    // Four in what happens, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
  });

  it("breaks up past 17.22 mT: at 20 mT ripples from 4.9 to 20.1 mm grow, the fastest 8.7 mm at 28.5 a second", async () => {
    renderWithProviders(<FerrofluidPage />);
    await flat();
    setSlider(F.play.field, "17.2");
    expect(await screen.findByText(F.play.flat)).toBeInTheDocument();
    setSlider(F.play.field, "20");
    expect(await screen.findByText(growing("4.9", "20.1", "8.7", "28.5"))).toBeInTheDocument();
  });

  it("lets the spikes rise until they stand 2.1 mm tall, then gives the answer: about a centimetre, 11.5 mm", async () => {
    vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance"] });
    renderWithProviders(<FerrofluidPage />);
    await flat();
    const verdict = fill(F.play.verdict, { wavelength: "9.98", spacing: "11.5" });
    expect(screen.queryByText(verdict)).not.toBeInTheDocument();
    setSlider(F.play.field, "20");
    await frames(3000);
    expect(screen.getByRole("img", { name: side("20.0", "2.1") })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: fill(F.play.top_spikes, { spacing: "11.5" }) })).toBeInTheDocument();
    expect(screen.getByText(verdict)).toBeInTheDocument();
    expect(screen.getAllByText("17.22").length).toBeGreaterThan(0);
  });

  it("shows when asked the onset by the curve, by the line and as measured: 17.22, 15.6 and 16.7 mT", async () => {
    renderWithProviders(<FerrofluidPage />);
    await flat();
    showAnswer();
    expect(await screen.findByText(F.numbers.onset)).toBeInTheDocument();
    expect(screen.getAllByText("17.22").length).toBeGreaterThan(0);
    expect(screen.getByText("15.6")).toBeInTheDocument();
    expect(screen.getByText("16.7")).toBeInTheDocument();
    expect(screen.getByText("9.98")).toBeInTheDocument();
  });

  it("keeps the runny fluid flat at 20 mT, where the viscous one breaks up", async () => {
    renderWithProviders(<FerrofluidPage />);
    await flat();
    setSlider(F.play.field, "20");
    expect(await screen.findByText(growing("4.9", "20.1", "8.7", "28.5"))).toBeInTheDocument();
    const fluids = screen.getByRole("radiogroup", { name: F.play.fluid });
    fireEvent.click(within(fluids).getByRole("radio", { name: F.fluids.thin }));
    expect(await screen.findByText(F.play.flat)).toBeInTheDocument();
  });

  it("sets up the measured onset flat, and the runny fluid at 27 mT growing at 36.2 a second", async () => {
    renderWithProviders(<FerrofluidPage />);
    await flat();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    fireEvent.click(buttons[2]);
    await waitFor(() => expect(sliderText(F.play.field)).toMatch(/^16\.7\b/));
    expect(screen.getByText(F.play.flat)).toBeInTheDocument();
    fireEvent.click(buttons[4]);
    await waitFor(() => expect(sliderText(F.play.field)).toMatch(/^27\.0\b/));
    expect(screen.getByRole("radio", { name: F.fluids.thin })).toBeChecked();
    expect(await screen.findByText(/ 36\.2 /, { selector: "[role=status]" })).toBeInTheDocument();
  });

  it("draws the preview's dish, its field swinging either side of the onset", async () => {
    renderWithProviders(<FerrofluidPreview paused />);
    expect(await screen.findByRole("img", { name: F.play.top_flat })).toBeInTheDocument();
  });
});

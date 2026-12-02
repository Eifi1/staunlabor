/**
 * Kelvin's thunderstorm's page against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the water running with no spark yet,
 * every equation explained, the build's figures with the time between sparks
 * held back, the sliders changing the running twin, and a check case's
 * "Set it up".
 */
import { beforeEach, describe, expect, it } from "vitest";
import { fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, showAnswer, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { KelvinPage } from "./kelvin-page";
import { useTried } from "./tried";

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

const waiting = E.kelvin.play.waiting.replace("{{start}}", "1");

describe("Kelvin's thunderstorm", () => {
  it("starts with the water running and no spark yet, every equation explained", async () => {
    renderWithProviders(<KelvinPage />);
    expect(await screen.findByRole("img", { name: E.kelvin.view })).toBeInTheDocument();
    expect(screen.getByText(waiting)).toBeInTheDocument();
    expect(
      screen.getByRole("img", {
        name: E.kelvin.play.trace.replace("{{seconds}}", "20").replace("{{kv}}", "15.0"),
      }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: E.kelvin.play.restart })).toBeInTheDocument();
    // Seven in the model, the exact step, the field's share; five check cases.
    expect(legends()).toHaveLength(14);
  });

  it("gives the exhibit's 15 kV and first spark at 9.6 s, and the 5.0 s between sparks once asked", async () => {
    renderWithProviders(<KelvinPage />);
    await screen.findByRole("img", { name: E.kelvin.view });
    expect(screen.getByText("15.0")).toBeInTheDocument();
    // The build's first spark, and the twin's wait for it as the water starts.
    expect(screen.getAllByText("9.6")).toHaveLength(2);
    expect(screen.getByText("0.56")).toBeInTheDocument();
    expect(screen.getByText("7.6")).toBeInTheDocument();
    expect(screen.queryByText(E.kelvin.figures.interval)).not.toBeInTheDocument();
    showAnswer();
    expect(screen.getByText(E.kelvin.figures.interval)).toBeInTheDocument();
    expect(screen.getByText("5.0")).toBeInTheDocument();
  });

  it("takes a wider gap and more drops while the water runs, without starting it anew", async () => {
    renderWithProviders(<KelvinPage />);
    await screen.findByRole("img", { name: E.kelvin.view });
    setSlider(E.kelvin.play.gap, "10");
    expect(await screen.findByText("30.0")).toBeInTheDocument();
    setSlider(E.kelvin.play.rate, "100");
    expect(await screen.findByText("2.00")).toBeInTheDocument();
    // Still the same run: the stray volt has not been put back by a restart.
    expect(screen.getByText(waiting)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: E.kelvin.play.restart }));
    expect(screen.getByText(waiting)).toBeInTheDocument();
  });

  it("sets the interval's case up: 80 drops a second through a 2 mm gap, sparking at 6 kV", async () => {
    renderWithProviders(<KelvinPage />);
    await screen.findByRole("img", { name: E.kelvin.view });
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(5);
    fireEvent.click(buttons[3]);
    expect(await screen.findByText("6.0")).toBeInTheDocument();
    expect(sliderText(E.kelvin.play.rate)).toMatch(/^80\b/);
    expect(sliderText(E.kelvin.play.gap)).toMatch(/^2\.0\b/);
    expect(screen.getByText("1.60")).toBeInTheDocument();
  });
});

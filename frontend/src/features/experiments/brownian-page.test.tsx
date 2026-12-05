/**
 * Brownian motion's page against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the droplets under the microscope with
 * the line 2·D·t held back, the whole run at once onto the engine's measured
 * mean square, a new run from the next seed, and a new droplet's D.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, showAnswer } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { BrownianPage } from "./brownian-page";
import { useTried } from "./tried";

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

const caption = (radius: string, run: number, celsius = "20") =>
  E.brownian.play.caption
    .replace("{{field}}", "40")
    .replace("{{drawn}}", "40")
    .replace("{{radius}}", radius)
    .replace("{{celsius}}", celsius)
    .replace("{{run}}", String(run));

describe("Brownian motion", () => {
  it("shows the droplets under the microscope, the line 2·D·t held back, every equation explained", async () => {
    renderWithProviders(<BrownianPage />);
    expect(await screen.findByRole("img", { name: E.brownian.view })).toBeInTheDocument();
    expect(screen.getByText(caption("0.50", 1))).toBeInTheDocument();
    expect(screen.queryByText(E.brownian.figures.expected)).not.toBeInTheDocument();
    // Three in the model, the step and the measured mean in how it is computed, five check cases.
    expect(legends()).toHaveLength(10);
    showAnswer();
    expect(screen.getByText(E.brownian.figures.expected)).toBeInTheDocument();
  });

  it("runs to the end at once, where the engine's run has wandered 4.2 µm, and shows the line", async () => {
    renderWithProviders(<BrownianPage />);
    await screen.findByRole("img", { name: E.brownian.view });
    fireEvent.click(screen.getByRole("button", { name: E.brownian.play.end }));
    expect(
      screen.getByText(E.brownian.play.done.replace("{{seconds}}", "20").replace("{{spread}}", "4.2")),
    ).toBeInTheDocument();
    expect(screen.getByText(E.brownian.figures.expected)).toBeInTheDocument();
    expect(screen.getByText(E.brownian.play.expected)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: E.brownian.play.end })).not.toBeInTheDocument();
  });

  it("starts again from the start, running, after a run has come to its end", async () => {
    renderWithProviders(<BrownianPage />);
    await screen.findByRole("img", { name: E.brownian.view });
    const run = screen.queryByRole("button", { name: PLAY.run });
    if (run) fireEvent.click(run);
    fireEvent.click(screen.getByRole("button", { name: E.brownian.play.end }));
    expect(screen.queryByRole("button", { name: PLAY.pause })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: PLAY.restart }));
    // Running again: the button offers to pause, the run is back at its start.
    expect(screen.getByRole("button", { name: PLAY.pause })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: E.brownian.play.end })).toBeInTheDocument();
    // Paused, too: "Start again" starts it, not only sets it back.
    fireEvent.click(screen.getByRole("button", { name: PLAY.pause }));
    fireEvent.click(screen.getByRole("button", { name: PLAY.restart }));
    expect(screen.getByRole("button", { name: PLAY.pause })).toBeInTheDocument();
  });

  it("takes the next seed for new droplets, and a droplet twice as large has half the D", async () => {
    renderWithProviders(<BrownianPage />);
    await screen.findByRole("img", { name: E.brownian.view });
    expect(
      screen.getByText(E.brownian.change.status.replace("{{diffusion}}", "0.428").replace("{{second}}", "0.93")),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: E.brownian.play.new }));
    expect(screen.getByText(caption("0.50", 2))).toBeInTheDocument();
    setSlider(E.brownian.change.radius, "1");
    expect(await screen.findByText(caption("1.00", 2))).toBeInTheDocument();
    expect(
      screen.getByText(E.brownian.change.status.replace("{{diffusion}}", "0.214").replace("{{second}}", "0.65")),
    ).toBeInTheDocument();
  });
});

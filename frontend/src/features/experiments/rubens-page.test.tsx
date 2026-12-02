/**
 * Rubens' flame tube's page against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): what it draws, what it holds back
 * until a tone of the pipe is found, the flames that air does not light, the
 * build card's figures from the port, and how many equations it explains.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, showAnswer, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { RubensPage, RubensPreview } from "./rubens-page";
import { useTried } from "./tried";
import fixtures from "./test-fixtures.json";
import { figures, modeHz, START_HZ, type Tube } from "./simulate/rubens";

const T = fixtures.defaults.rubens as Tube;
const R = E.rubens;

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

describe("Rubens' flame tube", () => {
  it("draws the pipe with its flames, at a start between two tones, with the sound and the flames explained", async () => {
    renderWithProviders(<RubensPage />);
    expect(await screen.findByRole("img", { name: R.view })).toBeInTheDocument();
    expect(sliderText(R.play.tone)).toMatch(/^450\b/);
    expect(screen.getByRole("slider", { name: R.play.drive })).toBeInTheDocument();
    // Three in what happens, two in how it is computed, one for each of the six check cases.
    expect(legends()).toHaveLength(11);
    expect(screen.getByText(R.sweet.numbers)).toBeInTheDocument();
  });

  it("starts with the flames nearly level, and the port's sixth tone stands them in six waves", () => {
    expect(START_HZ).toBe(450);
    const start = figures(T, START_HZ);
    expect((start.tallest ?? 0) - (start.shortest ?? 0)).toBeLessThan(0.002);
    const sixth = figures(T, modeHz(T, 6));
    expect(sixth.tall).toBe(6);
    expect(sixth.tall_at_nodes).toBe(true);
    expect(Math.round(sixth.end_pa)).toBe(205);
  });

  it("holds back the verdict and the resonance chart until a tone of the pipe is found", async () => {
    renderWithProviders(<RubensPage />);
    await screen.findByRole("img", { name: R.view });
    expect(screen.queryByText(R.play.verdict.nodes)).not.toBeInTheDocument();
    setSlider(R.play.tone, "493");
    await waitFor(() => expect(screen.getByText(R.play.verdict.nodes)).toBeInTheDocument());
    expect(screen.getByText(R.chart.caption)).toBeInTheDocument();
  });

  it("tells how the flames turn over when the loudspeaker is loud, once asked", async () => {
    renderWithProviders(<RubensPage />);
    await screen.findByRole("img", { name: R.view });
    showAnswer();
    setSlider(R.play.tone, "493");
    setSlider(R.play.drive, "300");
    await waitFor(() => expect(screen.getByText(R.play.verdict.antinodes)).toBeInTheDocument());
  });

  it("lights no flames in air", async () => {
    renderWithProviders(<RubensPage />);
    await screen.findByRole("img", { name: R.view });
    fireEvent.click(screen.getByRole("radio", { name: R.play.gases.air }));
    expect(await screen.findAllByText(R.play.no_flames)).not.toHaveLength(0);
  });

  it("lowers the pipe's tones when it is made longer", async () => {
    renderWithProviders(<RubensPage />);
    await screen.findByRole("img", { name: R.view });
    setSlider(R.change.length, "3");
    await waitFor(() => expect(sliderText(R.change.length)).toMatch(/^3\.00\b/));
    expect(modeHz({ ...T, length_m: 3 }, 1)).toBeCloseTo(41.1, 1);
    expect(screen.getByText("41.1")).toBeInTheDocument();
  });

  it("previews the pipe at its sixth tone", async () => {
    renderWithProviders(<RubensPreview paused />);
    expect(await screen.findByRole("img", { name: R.view })).toBeInTheDocument();
    expect(screen.getByText("493 Hz")).toBeInTheDocument();
  });
});

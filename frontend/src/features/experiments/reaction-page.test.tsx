/**
 * The pulsing reaction's page against a mocked engine whose answer is the
 * real engine's (`src/test/experiments.ts`): the beaker and the layer it
 * draws, what it says the beaker does as the factor moves, the period open
 * from the start, the tap on the layer, what the layer does with a whole wave and
 * a broken one, and how many equations it explains.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { ReactionPage } from "./reaction-page";
import { useTried } from "./tried";
import fixtures from "./test-fixtures.json";
import {
  LAYER,
  layerPoke,
  layerStart,
  layerStep,
  layerWipe,
  onset,
  periodTau,
  run,
  tauS,
  type Reaction,
} from "./simulate/reaction";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";

const R = fixtures.defaults.reaction as Reaction;

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

/** How many cells of the layer are excited (x above a tenth). */
const excited = (x: Float64Array) => x.reduce((n, v) => n + (v > 0.1 ? 1 : 0), 0);

describe("the pulsing reaction", () => {
  it("shows the beaker, the layer, the factor and the two edges, and explains twelve equations", async () => {
    renderWithProviders(<ReactionPage />);
    expect(await screen.findByRole("img", { name: E.reaction.play.view })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: E.reaction.layer.view })).toBeInTheDocument();
    expect(screen.getByRole("slider", { name: E.reaction.play.f })).toBeInTheDocument();
    expect(screen.getByText(E.reaction.figures.low)).toBeInTheDocument();
    expect(screen.getByText(E.reaction.figures.high)).toBeInTheDocument();
    const [low, high] = onset(R)!;
    expect([low.toFixed(3), high.toFixed(3)]).toEqual(["0.505", "2.397"]);
    // Four in what happens, two in how it is computed, one for each of the six checks.
    expect(legends()).toHaveLength(12);
  });

  it("says from the start how often the beaker turns blue, holding nothing back", async () => {
    renderWithProviders(<ReactionPage />);
    await screen.findByRole("img", { name: E.reaction.play.view });
    expect(screen.getByText(E.reaction.figures.period)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: E.frame.show })).not.toBeInTheDocument();
  });

  it("says the page's beaker keeps switching, every 6.2 minutes", async () => {
    renderWithProviders(<ReactionPage />);
    expect(await screen.findByText(E.reaction.play.regime_flashing)).toBeInTheDocument();
    const minutes = (periodTau(run(R, 30))! * tauS(R)) / 60;
    expect(minutes.toFixed(1)).toBe("6.2");
    expect(await screen.findByText(/the beaker turns blue every 6\.2 minutes/)).toBeInTheDocument();
  });

  it("rests red past the upper edge and blue below the lower one", async () => {
    renderWithProviders(<ReactionPage />);
    await screen.findByRole("img", { name: E.reaction.play.view });
    setSlider(E.reaction.play.f, "3");
    expect(await screen.findByText(E.reaction.play.regime_resting_red)).toBeInTheDocument();
    expect(await screen.findByText(/every deviation dies away/)).toBeInTheDocument();
    setSlider(E.reaction.play.f, "0.3");
    expect(await screen.findByText(E.reaction.play.regime_resting_blue)).toBeInTheDocument();
  });

  it("starts the resting layer with a tap", async () => {
    renderWithProviders(<ReactionPage />);
    const dish = await screen.findByRole("img", { name: E.reaction.layer.view });
    // The beaker runs as the page opens; the layer waits for its first tap.
    const paused = screen.getAllByRole("button", { name: PLAY.pause }).length;
    fireEvent.pointerDown(dish, { clientX: 10, clientY: 10, pointerId: 1 });
    fireEvent.pointerUp(dish, { clientX: 10, clientY: 10, pointerId: 1 });
    await waitFor(() => expect(screen.getAllByRole("button", { name: PLAY.pause })).toHaveLength(paused + 1));
  });
});

describe("the thin layer", () => {
  it("lets a whole ring run out at the rim, while a broken one curls up and keeps turning", () => {
    const whole = layerStart(LAYER);
    const broken = layerStart(LAYER);
    for (const state of [whole, broken]) layerPoke(LAYER, state, 50, 50);
    const steps = (tau: number) => Math.round(tau / LAYER.step);
    for (let k = 0; k < steps(2.5); k++) {
      layerStep(LAYER, whole);
      layerStep(LAYER, broken);
    }
    // A drag from the rim towards the middle, across the ring and a little
    // beside its centre (a cut through the very centre leaves two ends that
    // mirror each other cell for cell, and they meet and die): its ends are
    // left open.
    for (let row = 0; row <= 50; row += 2) layerWipe(LAYER, broken, row, 42);
    for (let k = 0; k < steps(40); k++) {
      layerStep(LAYER, whole);
      layerStep(LAYER, broken);
    }
    expect(excited(whole.x)).toBe(0);
    expect(excited(broken.x)).toBeGreaterThan(50);
    // Two dishes of 100 × 100 cells over 42.5 τ: some 10 s alone, and past
    // vitest's 30 s while other apps' checks share the machine (2026-12-02).
  }, 120_000);
});

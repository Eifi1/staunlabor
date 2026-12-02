/**
 * The falling slinky's page against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): what it draws, the let-go and the
 * hanging up again, the port's figures it shows and holds back, the trick's
 * numbers as the sliders move them, and how many equations it explains.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, showAnswer, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { SlinkyPage } from "./slinky-page";
import { useTried } from "./tried";
import fixtures from "./test-fixtures.json";
import { bottomLeavesS, collapseS, hangingLengthM, openShare, TURNS, type Slinky } from "./simulate/slinky";

const S = fixtures.defaults.slinky as Slinky;

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

describe("the falling slinky", () => {
  it("shows the slinky on the hand, the button to let go and the port's hanging length", async () => {
    renderWithProviders(<SlinkyPage />);
    expect(await screen.findByRole("img", { name: E.slinky.view })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: E.slinky.play.let_go })).toBeInTheDocument();
    // Nothing to hang up again before it was let go.
    expect(screen.getByRole("button", { name: E.slinky.play.hang })).toBeDisabled();
    // The page's slinky A hangs 1.26 m with about 10 turns closed at the bottom.
    expect(hangingLengthM(S)).toBeCloseTo(1.2613, 4);
    expect(Math.round((1 - openShare(S)) * TURNS)).toBe(10);
    expect(screen.getByText(E.slinky.figures.length)).toBeInTheDocument();
    expect(screen.getByText(E.slinky.figures.closed)).toBeInTheDocument();
    // Four in what happens, two in how it is computed, and one for each of
    // the five checks.
    expect(legends()).toHaveLength(11);
  });

  it("holds back how long the bottom end waits until asked", async () => {
    renderWithProviders(<SlinkyPage />);
    await screen.findByRole("img", { name: E.slinky.view });
    expect(screen.queryByText(E.slinky.figures.waits)).not.toBeInTheDocument();
    showAnswer();
    expect(screen.getByText(E.slinky.figures.waits)).toBeInTheDocument();
  });

  it("lets go from its button, and hangs the slinky up again", async () => {
    renderWithProviders(<SlinkyPage />);
    await screen.findByRole("img", { name: E.slinky.view });
    fireEvent.click(screen.getByRole("button", { name: E.slinky.play.let_go }));
    const hang = screen.getByRole("button", { name: E.slinky.play.hang });
    expect(hang).toBeEnabled();
    fireEvent.click(hang);
    expect(screen.getByRole("button", { name: E.slinky.play.hang })).toBeDisabled();
  });

  it("states the collapse time by the formula and by the chain, and the stone's fall in it", async () => {
    renderWithProviders(<SlinkyPage />);
    await screen.findByRole("img", { name: E.slinky.view });
    expect(collapseS(S)).toBeCloseTo(0.2693, 4);
    expect(bottomLeavesS(S)).toBeCloseTo(0.2696, 4);
    expect(
      screen.getByText(/After 0\.269 s the front reaches the bottom end.*after 0\.270 s.*fallen 0\.36 m/),
    ).toBeInTheDocument();
  });

  it("makes a heavier slinky wait longer", async () => {
    renderWithProviders(<SlinkyPage />);
    await screen.findByRole("img", { name: E.slinky.view });
    setSlider(E.slinky.change.mass, "300");
    await waitFor(() => expect(sliderText(E.slinky.change.mass)).toMatch(/^300\b/));
    const heavy = { ...S, mass_kg: 0.3 };
    expect(collapseS(heavy)).toBeGreaterThan(collapseS(S));
    const tc = collapseS(heavy).toFixed(3).replace(".", "\\.");
    expect(await screen.findByText(new RegExp(`After ${tc} s the front reaches the bottom end`))).toBeInTheDocument();
  });
});

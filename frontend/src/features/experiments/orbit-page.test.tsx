/**
 * Newton's cannon's page against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): what it draws, the shot fired and
 * flown to its landing, the speeds it holds back until asked, the mountain
 * that moves them, and how many equations it explains.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, showAnswer, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { OrbitPage } from "./orbit-page";
import { useTried } from "./tried";
import fixtures from "./test-fixtures.json";
import { advance, begin, circularSpeedMS, escapeSpeedMS, groundM, type Cannon } from "./simulate/orbit";

const C = fixtures.defaults.orbit as Cannon;

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

describe("Newton's cannon", () => {
  it("shows the Earth with the mountain, the fire button and the ball's figures", async () => {
    renderWithProviders(<OrbitPage />);
    expect(await screen.findByRole("img", { name: E.orbit.view })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: E.orbit.play.fire })).toBeEnabled();
    // Nothing fired yet: no path to clear and no flight to pause.
    expect(screen.getByRole("button", { name: E.orbit.play.clear })).toBeDisabled();
    expect(screen.getByText(E.orbit.figures.speed)).toBeInTheDocument();
    expect(screen.getByText(E.orbit.figures.height)).toBeInTheDocument();
    expect(sliderText(E.orbit.play.speed)).toMatch(/^6\.00\b/);
    expect(sliderText(E.orbit.play.height)).toMatch(/^200\b/);
    // Five in what happens, one in how it is computed, and one for each of
    // the five checks.
    expect(legends()).toHaveLength(11);
  });

  it("holds back the speeds of the circle and of the escape until asked", async () => {
    renderWithProviders(<OrbitPage />);
    await screen.findByRole("img", { name: E.orbit.view });
    expect(screen.queryByText(E.orbit.figures.circle)).not.toBeInTheDocument();
    expect(screen.queryByText(E.orbit.figures.escape)).not.toBeInTheDocument();
    showAnswer();
    expect(screen.getByText(E.orbit.figures.circle)).toBeInTheDocument();
    expect(screen.getByText(E.orbit.figures.escape)).toBeInTheDocument();
    // From the page's mountain, 200 km up: 7.79 and 11.01 km/s.
    expect(circularSpeedMS(C.height_m) / 1000).toBeCloseTo(7.788, 3);
    expect(escapeSpeedMS(C.height_m) / 1000).toBeCloseTo(11.015, 3);
    expect(screen.getByText("7.79")).toBeInTheDocument();
    expect(screen.getByText("11.01")).toBeInTheDocument();
  });

  it("fires the page's shot, which lands where the port's steps bring it down", async () => {
    renderWithProviders(<OrbitPage />);
    await screen.findByRole("img", { name: E.orbit.view });
    fireEvent.click(screen.getByRole("radio", { name: E.orbit.play.paces["3600"] }));
    fireEvent.click(screen.getByRole("button", { name: E.orbit.play.fire }));
    let landed = begin(C);
    while (landed.outcome === "flying" && landed.t < 3600) landed = advance(landed)[0];
    expect(landed.outcome).toBe("landed");
    expect(groundM(landed) / 1000).toBeCloseTo(1936.2, 1);
    expect(await screen.findByText(/^Landed after 5\.4 min, 1,936 km from the mountain\.$/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: E.orbit.play.clear })).toBeEnabled();
  });

  it("moves the circle's speed as the mountain grows", async () => {
    renderWithProviders(<OrbitPage />);
    await screen.findByRole("img", { name: E.orbit.view });
    showAnswer();
    setSlider(E.orbit.play.height, "0");
    await waitFor(() => expect(sliderText(E.orbit.play.height)).toMatch(/^0\b/));
    // At the ground the circle takes 7.91 km/s and the escape 11.19 km/s.
    expect(screen.getByText("7.91")).toBeInTheDocument();
    expect(screen.getByText("11.19")).toBeInTheDocument();
  });

  it("refuses a speed the model does not take, and will not fire it", async () => {
    renderWithProviders(<OrbitPage />);
    await screen.findByRole("img", { name: E.orbit.view });
    const box = screen.getAllByRole("textbox")[0] ?? screen.getAllByRole("spinbutton")[0];
    fireEvent.change(box, { target: { value: "20" } });
    fireEvent.blur(box);
    expect(await screen.findByText(E.orbit.play.refused)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: E.orbit.play.fire })).toBeDisabled();
  });
});

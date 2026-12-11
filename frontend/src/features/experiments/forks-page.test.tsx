/**
 * The balancing forks: the page against a mocked engine whose answer is the
 * real engine's (`src/test/experiments.ts`): the glass and the forks from the
 * side, the centre of mass held back until tried, the forks turned up until
 * they tip, the nudge and the rest, the toothpick burnt back, the grips on the
 * keyboard, the trick's figures and the check cases' "Set it up".
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, showAnswer, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { ForksPage } from "./forks-page";
import { useTried } from "./tried";

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

const S = E.forks;
const fill = (text: string, values: Record<string, string>) =>
  Object.entries(values).reduce((out, [key, value]) => out.replace(`{{${key}}}`, value), text);

async function sideView() {
  return screen.findByRole("group", { name: S.view });
}

describe("the balancing forks", () => {
  it("hangs the forks from the rim and explains every equation with the engine's numbers", async () => {
    renderWithProviders(<ForksPage />);
    await sideView();
    expect(screen.getByText(S.play.holds)).toBeInTheDocument();
    // Two forks of 38 g and a toothpick of 0.13 g; the centre 8.9 cm below the
    // rim, the toothpick almost level; a swing of 0.72 s; friction 0.01.
    expect(screen.getByText(fill(S.model.centre, { fork: "38", pick: "0.13", total: "76.1" }))).toBeInTheDocument();
    expect(screen.getByText(fill(S.model.rest, { depth: "8.9", tilt: "0.8" }))).toBeInTheDocument();
    expect(screen.getByText(fill(S.model.period, { period: "0.72" }))).toBeInTheDocument();
    expect(screen.getByText(fill(S.model.friction, { mu: "0.01", level: "0.05" }))).toBeInTheDocument();
    expect(screen.getByText(S.computed.left_out)).toBeInTheDocument();
    // Five in the model, one in how it is computed, five check cases.
    expect(legends()).toHaveLength(11);
  });

  it("holds back where the centre of mass hangs until asked: 8.9 cm straight below the rim", async () => {
    renderWithProviders(<ForksPage />);
    await sideView();
    const where = fill(S.play.where, { depth: "8.9" });
    expect(screen.queryByText(where)).not.toBeInTheDocument();
    showAnswer();
    expect(screen.getByText(where)).toBeInTheDocument();
  });

  it("tips once the handles point up, and has nothing to nudge then", async () => {
    renderWithProviders(<ForksPage />);
    await sideView();
    setSlider(S.play.angle, "-20");
    expect(await screen.findByText(S.play.tips)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: S.play.nudge })).toBeDisabled();
    setSlider(S.play.angle, "60");
    expect(await screen.findByText(S.play.holds)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: S.play.nudge })).toBeEnabled();
  });

  it("says a steep rest hangs only on the rim's friction: straight down, at least 0.49, the toothpick 26.0° off level", async () => {
    renderWithProviders(<ForksPage />);
    await sideView();
    setSlider(S.play.angle, "90");
    expect(await screen.findByText(fill(S.play.leans, { mu: "0.49", tilt: "26.0" }))).toBeInTheDocument();
    expect(screen.queryByText(S.play.holds)).not.toBeInTheDocument();
    // Still a rest to swing about: the centre of mass lies below the toothpick.
    expect(screen.getByRole("button", { name: S.play.nudge })).toBeEnabled();
    // Nearly level again (60°, a friction of 0.014 needed): it holds.
    setSlider(S.play.angle, "60");
    expect(await screen.findByText(S.play.holds)).toBeInTheDocument();
  });

  it("swings when nudged and comes to rest when asked", async () => {
    renderWithProviders(<ForksPage />);
    await sideView();
    const rest = screen.getByRole("button", { name: S.play.still });
    expect(rest).toBeDisabled();
    act(() => fireEvent.click(screen.getByRole("button", { name: S.play.nudge })));
    // Nudged, the answer is out: the reader has tried it.
    expect(screen.getByText(fill(S.play.where, { depth: "8.9" }))).toBeInTheDocument();
    expect(screen.getByRole("button", { name: S.play.still })).toBeEnabled();
    act(() => fireEvent.click(screen.getByRole("button", { name: S.play.still })));
    expect(screen.getByRole("button", { name: S.play.still })).toBeDisabled();
  });

  it("burns the toothpick back to the rim and still hangs; moving the forks brings a new toothpick", async () => {
    renderWithProviders(<ForksPage />);
    await sideView();
    act(() => fireEvent.click(screen.getByRole("button", { name: S.play.burn })));
    expect(screen.getByRole("button", { name: S.play.fresh })).toBeInTheDocument();
    expect(screen.getByText(S.play.holds)).toBeInTheDocument();
    setSlider(S.play.crossing, "4");
    expect(await screen.findByRole("button", { name: S.play.burn })).toBeInTheDocument();
    // At the toothpick's very end nothing lies over the glass to burn.
    setSlider(S.play.crossing, "6.5");
    await waitFor(() => expect(screen.getByRole("button", { name: S.play.burn })).toBeDisabled());
  });

  it("turns the forks and moves their joint with the arrow keys on the grips", async () => {
    renderWithProviders(<ForksPage />);
    await sideView();
    const handles = screen.getByRole("slider", { name: S.play.grip_handles });
    act(() => fireEvent.keyDown(handles, { key: "ArrowRight" }));
    await waitFor(() => expect(sliderText(S.play.angle)).toMatch(/^61\b/));
    act(() => fireEvent.keyDown(handles, { key: "ArrowLeft", shiftKey: true }));
    await waitFor(() => expect(sliderText(S.play.angle)).toMatch(/^56\b/));
    const joint = screen.getByRole("slider", { name: S.play.grip_joint });
    act(() => fireEvent.keyDown(joint, { key: "ArrowLeft", shiftKey: true }));
    await waitFor(() => expect(sliderText(S.play.crossing)).toMatch(/^4\.5\b/));
  });

  it("states the trick's figures: the reach, the burnt toothpick and the forks hung straight down", async () => {
    renderWithProviders(<ForksPage />);
    await sideView();
    expect(screen.getByText(fill(S.sweet.below, { reach: "5.0", drop: "17.8", depth: "8.9" }))).toBeInTheDocument();
    expect(
      screen.getByText(fill(S.sweet.burn, { inside: "1.5", mg: "30", total: "76.1", shift: "35", dtilt: "0.002" })),
    ).toBeInTheDocument();
    expect(screen.getByText(fill(S.sweet.down, { tilt: "26", mu: "0.49" }))).toBeInTheDocument();
  });

  it("sets up its check cases: the forks straight down, and the toothpick burnt back", async () => {
    renderWithProviders(<ForksPage />);
    await sideView();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(5);
    act(() => fireEvent.click(buttons[2]));
    await waitFor(() => expect(sliderText(S.play.angle)).toMatch(/^90\b/));
    act(() => fireEvent.click(buttons[4]));
    await waitFor(() => expect(sliderText(S.play.angle)).toMatch(/^60\b/));
    expect(screen.getByRole("button", { name: S.play.fresh })).toBeInTheDocument();
  });
});

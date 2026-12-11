/**
 * The electrostatic dance: the page against a mocked engine whose answer is
 * the real engine's (`src/test/experiments.ts`): the plates and the beads,
 * every equation explained, the build's figures, the answer held back until
 * the dance is over, a plate held by a supply, a charge too weak to lift a
 * bead, and a check case's "Set it up".
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, showAnswer, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { DancePage } from "./dance-page";
import { useTried } from "./tried";

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

const D = E.dance;
const fill = (text: string, values: Record<string, string | number>) =>
  Object.entries(values).reduce((out, [key, value]) => out.replace(`{{${key}}}`, String(value)), text);

async function drawing() {
  return screen.findByRole("img", { name: D.view });
}

describe("the electrostatic dance", () => {
  it("draws the plates and the beads and says why they hop, every equation explained", async () => {
    renderWithProviders(<DancePage />);
    await drawing();
    expect(screen.getByText(D.model.field)).toBeInTheDocument();
    expect(screen.getByText(D.sweet.stop)).toBeInTheDocument();
    expect(screen.getByText(D.model.foam)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: D.play.rub })).toBeInTheDocument();
    // Seven in the model, one in how it is computed, five check cases.
    expect(legends()).toHaveLength(13);
  });

  it("lifts every bead as the rubbed plate is laid on", async () => {
    renderWithProviders(<DancePage />);
    await drawing();
    expect(screen.getByText(fill(D.play.dancing, { dancing: 25, total: 25 }))).toBeInTheDocument();
    expect(screen.getByRole("img", { name: fill(D.play.trace, { seconds: 6, lift: "28.5" }) })).toBeInTheDocument();
  });

  it("gives the build's field, a bead's charge, its lift-off and its round trips", async () => {
    renderWithProviders(<DancePage />);
    await drawing();
    // The field after rubbing, in the build's figures and the twin's at the start.
    expect(screen.getAllByText("282")).toHaveLength(2);
    expect(screen.getByText("116")).toBeInTheDocument();
    expect(screen.getByText("31.9")).toBeInTheDocument();
    expect(screen.getByText("23.3")).toBeInTheDocument();
    expect(screen.getByText("35.5")).toBeInTheDocument();
    expect(screen.getByText("8.3")).toBeInTheDocument();
  });

  it("holds back whether the plate is empty until asked: 22.2 nC of 100 nC stay on it", async () => {
    renderWithProviders(<DancePage />);
    await drawing();
    const verdict = fill(D.figures.verdict, { left: "22.2", start: "100", share: "22", first: "28.5" });
    expect(screen.queryByText(verdict)).not.toBeInTheDocument();
    expect(screen.queryByText(D.figures.left)).not.toBeInTheDocument();
    showAnswer();
    expect(screen.getByText(verdict)).toBeInTheDocument();
    expect(screen.getByText(D.figures.left)).toBeInTheDocument();
    expect(screen.getByText("4.5")).toBeInTheDocument();
    expect(screen.getByText("24.5")).toBeInTheDocument();
  });

  it("keeps the dance going with the plate on a supply", async () => {
    renderWithProviders(<DancePage />);
    await drawing();
    act(() => fireEvent.click(screen.getByRole("radio", { name: D.play.plates.held })));
    expect(await screen.findByText(fill(D.play.held_status, { dancing: 25, total: 25 }))).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: D.play.plates.held })).toBeChecked();
  });

  it("lifts no bead with too little charge on the plate", async () => {
    renderWithProviders(<DancePage />);
    await drawing();
    setSlider(D.play.charge, "20");
    expect(sliderText(D.play.charge)).toMatch(/^20\b/);
    expect(await screen.findByText(fill(D.play.weak, { first: "28.5" }))).toBeInTheDocument();
    showAnswer();
    expect(screen.getByText(fill(D.figures.verdict_weak, { first: "28.5" }))).toBeInTheDocument();
  });

  it("sets up the stop's case: the plate held, no air", async () => {
    renderWithProviders(<DancePage />);
    await drawing();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(5);
    act(() => fireEvent.click(buttons[4]));
    await waitFor(() => expect(screen.getByRole("switch", { name: D.play.air })).not.toBeChecked());
    expect(screen.getByRole("radio", { name: D.play.plates.held })).toBeChecked();
    // Without air the middle bead hops 40.1 times a second.
    expect(await screen.findByText("40.1")).toBeInTheDocument();
  });
});

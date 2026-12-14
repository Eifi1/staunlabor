/**
 * The ball launcher: the page against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the flight and the machine drawn, the
 * throw worked out from the rims, the bend held back until asked, the wheels
 * one above the other, equal rims, no air, Nathan's pitch set up from its
 * check case, and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, showAnswer, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { LauncherPage, LauncherPreview } from "./launcher-page";
import { useTried } from "./tried";

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

const L = E.launcher;
const fill = (text: string, values: Record<string, string>) =>
  Object.entries(values).reduce((out, [key, value]) => out.replace(`{{${key}}}`, value), text);

async function flight() {
  return screen.findByRole("img", { name: L.flight_view });
}

describe("The ball launcher", () => {
  it("draws the throw and the speeds across the ball, and works out the throw from the rims, every equation explained", async () => {
    renderWithProviders(<LauncherPage />);
    await flight();
    expect(screen.getByRole("img", { name: L.trick_view })).toBeInTheDocument();
    // Rims at 30 and 20 m/s: off at 25 m/s, 21.9 turns a second, S = 0.20.
    expect(
      screen.getByText(fill(L.sweet.now, { v1: "30.0", v2: "20.0", v: "25.0", turns: "21.9", s: "0.20" })),
    ).toBeInTheDocument();
    // The Magnus force at the throw, a quarter of the weight.
    expect(screen.getByText(fill(L.sweet.faster, { share: "24" }))).toBeInTheDocument();
    expect(screen.getByText(L.play.phase.ready)).toBeInTheDocument();
    // Five in the model, one in how it is computed, five check cases.
    expect(legends()).toHaveLength(11);
  });

  it("holds back which way the ball bends until asked: right, towards the slower wheel, 43 cm at 15 m", async () => {
    renderWithProviders(<LauncherPage />);
    await flight();
    const verdict = fill(L.play.verdict.right, { distance: "15.0", bend: "43" });
    expect(screen.queryByText(verdict)).not.toBeInTheDocument();
    expect(screen.queryByText(L.chart.hint_side)).not.toBeInTheDocument();
    showAnswer();
    expect(screen.getByText(verdict)).toBeInTheDocument();
    expect(screen.getByText(L.chart.hint_side)).toBeInTheDocument();
    expect(screen.getByText(L.play.caption)).toBeInTheDocument();
  });

  it("one above the other, the faster lower wheel floats the ball 43 cm above the throw without spin", async () => {
    renderWithProviders(<LauncherPage />);
    await flight();
    act(() => fireEvent.click(screen.getByRole("radio", { name: L.play.layouts.stacked })));
    expect(await screen.findByRole("slider", { name: L.play.wheel1.stacked })).toBeInTheDocument();
    showAnswer();
    expect(screen.getByText(fill(L.play.verdict.floats, { distance: "15.0", bend: "43" }))).toBeInTheDocument();
    expect(screen.getByText(L.chart.hint_stacked)).toBeInTheDocument();
  });

  it("with both rims equally fast throws straight, and without air nothing bends", async () => {
    renderWithProviders(<LauncherPage />);
    await flight();
    setSlider(L.play.wheel1.side, "20");
    expect(sliderText(L.play.wheel1.side)).toContain("20.0");
    expect(
      await screen.findByText(fill(L.sweet.now, { v1: "20.0", v2: "20.0", v: "20.0", turns: "0.0", s: "0.00" })),
    ).toBeInTheDocument();
    showAnswer();
    expect(screen.getByText(L.play.verdict.straight)).toBeInTheDocument();
    setSlider(L.play.wheel1.side, "30");
    setSlider(L.change.air, "0");
    expect(await screen.findByText(L.play.verdict.airless)).toBeInTheDocument();
  });

  it("sets up Nathan's pitch from its check case: 54 cm to the right after 55 ft", async () => {
    renderWithProviders(<LauncherPage />);
    await flight();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(5);
    act(() => fireEvent.click(buttons[3]));
    await waitFor(() => expect(sliderText(L.play.wheel1.side)).toContain("40.4"));
    showAnswer();
    expect(await screen.findByText(fill(L.play.verdict.right, { distance: "16.8", bend: "54" }))).toBeInTheDocument();
  });

  it("previews the throw, no controls", async () => {
    renderWithProviders(<LauncherPreview paused />);
    expect(await screen.findByRole("img", { name: L.flight_view })).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

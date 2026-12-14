/**
 * Coriolis at the billiard table: the page against a mocked engine whose answer
 * is the real engine's (`src/test/experiments.ts`): the table and the cue ball
 * drawn, the five and two sevenths worked out for the shot, the answer held
 * until asked, the cue's three strokes, a full stun hit, a harder shot, and
 * the check cases' "Set it up".
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, showAnswer, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { BilliardsPage } from "./billiards-page";
import { useTried } from "./tried";

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

const B = E.billiards;
const fill = (text: string, values: Record<string, string>) =>
  Object.entries(values).reduce((out, [key, value]) => out.replace(`{{${key}}}`, value), text);

async function table() {
  return screen.findByRole("img", { name: B.table_view });
}

describe("Coriolis at the billiard table", () => {
  it("draws the table and the cue ball, and works out the shot's five and two sevenths, every equation explained", async () => {
    renderWithProviders(<BilliardsPage />);
    await table();
    expect(screen.getByRole("img", { name: B.cue_view })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: B.trick_view })).toBeInTheDocument();
    // Rolling at a half-ball hit, 2 m/s: 1.00 m/s along the tangent, the spin's 2.00 m/s, on at 1.12 m/s, 33.7°.
    expect(
      screen.getByText(fill(B.sweet.now, { v0: "1.00", w0: "2.00", vf: "1.12", cue: "33.7" })),
    ).toBeInTheDocument();
    // It slides 0.25 s and rolls from 26 cm; a ball struck at its centre slides 50 cm.
    expect(
      screen.getByText(fill(B.sweet.speed, { slide: "0.25", roll: "26", speed: "2.0", stun: "50" })),
    ).toBeInTheDocument();
    expect(screen.getByText(fill(B.play.phase.ready, { cut: "30.0" }))).toBeInTheDocument();
    // Seven in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(14);
  });

  it("holds back where the cue ball goes until asked: narrower, 63.7° from the object ball, bent 26.3° forward", async () => {
    renderWithProviders(<BilliardsPage />);
    await table();
    const verdict = fill(B.play.verdict.follow, { bend: "26.3", between: "63.7", cue: "33.7" });
    expect(screen.queryByText(verdict)).not.toBeInTheDocument();
    expect(screen.queryByText(B.chart.hint)).not.toBeInTheDocument();
    showAnswer();
    expect(screen.getByText(verdict)).toBeInTheDocument();
    expect(screen.getByText(B.chart.hint)).toBeInTheDocument();
    expect(screen.getByText(B.play.caption)).toBeInTheDocument();
  });

  it("struck at the centre, keeps the cue ball on the tangent line at a right angle, and a full hit stops it dead", async () => {
    renderWithProviders(<BilliardsPage />);
    await table();
    act(() => fireEvent.click(screen.getByRole("button", { name: B.play.strokes.stun })));
    expect(sliderText(B.play.tip)).toContain("0.00");
    expect(
      await screen.findByText(fill(B.sweet.now, { v0: "1.00", w0: "0.00", vf: "0.71", cue: "60.0" })),
    ).toBeInTheDocument();
    showAnswer();
    expect(screen.getByText(fill(B.play.verdict.stun, { between: "90.0" }))).toBeInTheDocument();
    setSlider(B.play.cut, "0");
    expect(await screen.findByText(B.play.verdict.stop)).toBeInTheDocument();
  });

  it("shot harder, slides four times as far but still leaves at 33.7°", async () => {
    renderWithProviders(<BilliardsPage />);
    await table();
    setSlider(B.change.speed, "4");
    expect(sliderText(B.change.speed)).toContain("4.0");
    expect(
      await screen.findByText(fill(B.sweet.speed, { slide: "0.50", roll: "104", speed: "4.0", stun: "200" })),
    ).toBeInTheDocument();
    expect(
      screen.getByText(fill(B.sweet.now, { v0: "2.00", w0: "4.00", vf: "2.23", cue: "33.7" })),
    ).toBeInTheDocument();
  });

  it("sets up the drawn half-ball hit from its check case: the cue ball comes back at 109.1°", async () => {
    renderWithProviders(<BilliardsPage />);
    await table();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    await waitFor(() => expect(sliderText(B.play.tip)).toContain("−0.40"));
    showAnswer();
    expect(
      await screen.findByText(fill(B.play.verdict.draw, { bend: "49.1", between: "139.1", cue: "109.1" })),
    ).toBeInTheDocument();
  });
});

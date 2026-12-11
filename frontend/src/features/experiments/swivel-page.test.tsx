/**
 * The chair and the wheel: the page against a mocked engine whose answer is
 * the real engine's (`src/test/experiments.ts`): the person from the front and
 * the chair from above, the flip twice the wheel's and a little more than
 * twice the level's, the hands' torque and the chair's energy, the bearing's
 * toll, the answer held back until asked, the arms pulled in, a slower wheel,
 * and the check cases' "Set it up".
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, showAnswer, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { SwivelPage } from "./swivel-page";
import { useTried } from "./tried";

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

const S = E.swivel;
const fill = (text: string, values: Record<string, string>) =>
  Object.entries(values).reduce((out, [key, value]) => out.replace(`{{${key}}}`, value), text);

async function frontView() {
  return screen.findByRole("img", { name: S.front_view });
}

describe("the chair and the wheel", () => {
  it("draws the person from the front and the chair from above and says why the chair turns, every equation explained", async () => {
    renderWithProviders(<SwivelPage />);
    await frontView();
    expect(screen.getByRole("img", { name: S.top_view })).toBeInTheDocument();
    // The page's build: turned over 0.41 turns a second, level 0.20, 2.07 times.
    expect(screen.getByText(fill(S.sweet.flip, { flip: "0.41", level: "0.20", ratio: "2.07" }))).toBeInTheDocument();
    // A flip in a second: 12.9 N·m in the hands, 10.6 J in the chair.
    expect(screen.getByText(fill(S.sweet.hands, { torque: "12.9", energy: "10.6" }))).toBeInTheDocument();
    // Brought back after ten seconds: 0.053 turns a second backwards; held over, still after 82 s.
    expect(screen.getByText(fill(S.sweet.replay, { back: "0.053", stops: "82" }))).toBeInTheDocument();
    expect(screen.getByText(S.model.left_out)).toBeInTheDocument();
    // Five in the model, one in the trick, one in how it is computed, five check cases.
    expect(legends()).toHaveLength(12);
  });

  it("holds back what the chair does turned over until asked: 0.41 turns a second, a little more than twice the level's", async () => {
    renderWithProviders(<SwivelPage />);
    await frontView();
    const verdict = fill(S.play.verdict, { flip: "0.41", level: "0.20" });
    expect(screen.queryByText(verdict)).not.toBeInTheDocument();
    showAnswer();
    expect(screen.getByText(verdict)).toBeInTheDocument();
    expect(screen.getByText(S.play.caption)).toBeInTheDocument();
  });

  it("turns the wheel over with the button: the hands aim the axle upside down", async () => {
    renderWithProviders(<SwivelPage />);
    await frontView();
    expect(sliderText(S.play.tilt)).toContain("0");
    act(() => fireEvent.click(screen.getByRole("button", { name: S.play.turn_over })));
    await waitFor(() => expect(sliderText(S.play.tilt)).toContain("180"));
  });

  it("turns the chair faster with the wheel pulled in, and slower with a slower wheel", async () => {
    renderWithProviders(<SwivelPage />);
    await frontView();
    setSlider(S.play.reach, "45");
    expect(
      await screen.findByText(fill(S.sweet.flip, { flip: "0.44", level: "0.21", ratio: "2.07" })),
    ).toBeInTheDocument();
    setSlider(S.play.spin, "2");
    expect(
      await screen.findByText(fill(S.sweet.flip, { flip: "0.29", level: "0.14", ratio: "2.07" })),
    ).toBeInTheDocument();
  });

  it("sets up the flip without friction from its check case: the chair keeps its turn and stops when the wheel is back", async () => {
    renderWithProviders(<SwivelPage />);
    await frontView();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(5);
    act(() => fireEvent.click(buttons[1]));
    await waitFor(() => expect(sliderText(S.change.friction)).toContain("0.00"));
    expect(await screen.findByText(S.sweet.replay_free)).toBeInTheDocument();
    await waitFor(() => expect(sliderText(S.play.tilt)).toContain("180"));
  });
});

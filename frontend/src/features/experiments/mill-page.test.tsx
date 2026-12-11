/**
 * The millstone in a circle: the page against a mocked engine whose answer is
 * the real engine's (`src/test/experiments.ts`): the mill from above and a
 * wheel from the side, the extra push of the page's disc and a ring, the turn
 * that doubles the weight, Magnus's example, the scale reading the weight while
 * the mill stands and more once it turns, either way round, the answer held
 * back until asked, and the check cases' "Set it up".
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider, showAnswer, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { MillPage } from "./mill-page";
import { useTried } from "./tried";

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

const M = E.mill;
const fill = (text: string, values: Record<string, string>) =>
  Object.entries(values).reduce((out, [key, value]) => out.replace(`{{${key}}}`, value), text);

async function sideView() {
  return screen.findByRole("img", { name: M.side_view });
}

describe("the millstone in a circle", () => {
  it("draws the mill from above and a wheel from the side and says why it presses harder, every equation explained", async () => {
    renderWithProviders(<MillPage />);
    await sideView();
    expect(screen.getByRole("img", { name: M.top_view })).toBeInTheDocument();
    // The page's stone: 48 turns a minute, 628 kg·m²/s, 1974 N·m, at 0.80 m 2.47 kN more.
    expect(
      screen.getByText(
        fill(M.model.numbers, { spin: "48", momentum: "628", torque: "1,974", track: "0.80", extra: "2.47" }),
      ),
    ).toBeInTheDocument();
    // At 30 turns a minute a disc of 0.50 m presses 25.2 % more, a ring 50.3 %.
    expect(
      screen.getByText(fill(M.sweet.numbers, { rpm: "30", radius: "0.50", disc: "25.2", ring: "50.3" })),
    ).toBeInTheDocument();
    // Twice its weight from 59.8 turns a minute, the ring from 42.3; Magnus's wheel 111.8 % more.
    expect(screen.getByText(fill(M.sweet.twice, { disc: "59.8", ring: "42.3" }))).toBeInTheDocument();
    expect(screen.getByText(fill(M.sweet.magnus, { share: "111.8" }))).toBeInTheDocument();
    expect(screen.getByText(M.model.left_out)).toBeInTheDocument();
    // Five in the model, two in the trick, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(14);
  });

  it("reads the weight on the scale while the mill stands, and more once it turns", async () => {
    renderWithProviders(<MillPage />);
    const side = await sideView();
    expect(within(side).getByText("1,000 kg")).toBeInTheDocument();
    act(() => fireEvent.click(screen.getByRole("button", { name: PLAY.start })));
    await waitFor(() => expect(within(side).getByText("1,252 kg")).toBeInTheDocument());
  });

  it("holds back what the scale shows until asked: 25.2 % more than the weight, and just the same turned the other way", async () => {
    renderWithProviders(<MillPage />);
    await sideView();
    const verdict = fill(M.play.verdict, { rpm: "30", scale: "1,252", mass: "1,000", share: "25.2" });
    expect(screen.queryByText(verdict)).not.toBeInTheDocument();
    showAnswer();
    expect(screen.getByText(verdict)).toBeInTheDocument();
    expect(screen.getByText(M.play.caption)).toBeInTheDocument();
    setSlider(M.play.rpm, "-30");
    expect(await screen.findByText(verdict)).toBeInTheDocument();
    setSlider(M.play.rpm, "0");
    expect(await screen.findByText(M.play.verdict_still)).toBeInTheDocument();
  });

  it("presses twice as much more with a ring, and the same whatever the wheel weighs", async () => {
    renderWithProviders(<MillPage />);
    await sideView();
    showAnswer();
    act(() => fireEvent.click(screen.getByRole("radio", { name: M.play.shapes.ring })));
    expect(
      await screen.findByText(fill(M.play.verdict, { rpm: "30", scale: "1,503", mass: "1,000", share: "50.3" })),
    ).toBeInTheDocument();
    setSlider(M.play.mass, "2000");
    expect(
      await screen.findByText(fill(M.play.verdict, { rpm: "30", scale: "3,006", mass: "2,000", share: "50.3" })),
    ).toBeInTheDocument();
  });

  it("sets up Magnus's example from its check case: a wheel of 20 cm at 100 turns a minute", async () => {
    renderWithProviders(<MillPage />);
    await sideView();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    await waitFor(() => expect(sliderText(M.play.radius)).toContain("0.20"));
    expect(sliderText(M.play.rpm)).toContain("100");
  });
});

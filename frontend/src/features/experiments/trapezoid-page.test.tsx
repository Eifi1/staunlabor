/**
 * The trapezoid window's page against a mocked engine whose answer is the
 * real engine's (`src/test/experiments.ts`): the three views and every
 * equation explained, the answer held until asked, the swing and where it
 * turns back, the check cases' "Set it up" holding the window at a turn, an
 * eye moved close enough to see it turn, and a rectangle seen as it turns.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider, showAnswer, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { TrapezoidPage } from "./trapezoid-page";
import { useTried } from "./tried";

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

const T = E.trapezoid;

/** A figure tile's text, found by its label: the label and the number beside it. */
function tile(label: string): string {
  let node: HTMLElement | null = screen.getByText(label);
  while (node && !/\d/.test(node.textContent ?? "")) node = node.parentElement;
  return node?.textContent ?? "";
}

const setUp = async (index: number) => {
  const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
  expect(buttons).toHaveLength(5);
  fireEvent.click(buttons[index]);
};

describe("the trapezoid window", () => {
  it("shows the window as it turns, as one eye takes it and as that eye sees it, every equation explained", async () => {
    renderWithProviders(<TrapezoidPage />);
    expect(await screen.findByRole("img", { name: T.view_true })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: T.view_believed })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: T.view_picture })).toBeInTheDocument();
    // The page's numbers, in the model's and the trick's words.
    expect(screen.getByText(T.model.numbers)).toBeInTheDocument();
    expect(screen.getByText(T.sweet.never)).toBeInTheDocument();
    // Five in the model, five check cases.
    expect(legends()).toHaveLength(10);
  });

  it("holds back whether it swings until asked, then says it swings 97.2° and turns back at 138.6°", async () => {
    renderWithProviders(<TrapezoidPage />);
    await screen.findByRole("img", { name: T.view_true });
    expect(screen.queryByText(T.status.swings)).not.toBeInTheDocument();
    expect(screen.queryByText(T.figures.swing)).not.toBeInTheDocument();
    showAnswer();
    expect(await screen.findByText(T.status.swings)).toBeInTheDocument();
    expect(tile(T.figures.swing)).toMatch(/97\.2/);
    expect(tile(T.figures.reversal)).toMatch(/138\.6/);
    expect(tile(T.figures.limit)).toMatch(/0\.90/);
    expect(tile(T.figures.slant)).toMatch(/53\.1/);
    expect(tile(T.figures.period)).toMatch(/12\.0/);
  });

  it("sets up the tall end turned straight away: still 1.2 times as tall, and taken to point at the eye", async () => {
    renderWithProviders(<TrapezoidPage />);
    await screen.findByRole("img", { name: T.view_true });
    await setUp(0);
    await waitFor(() => expect(tile(T.figures.turn)).toMatch(/180/));
    expect(screen.getByRole("button", { name: PLAY.run })).toBeInTheDocument();
    expect(tile(T.figures.ratio)).toMatch(/1\.20/);
    expect(tile(T.figures.believed)).toMatch(/(^|\D)0\s*°/);
    // Square-on: the tall end 37° from pointing at the eye, the rectangle turned 53°.
    await setUp(1);
    await waitFor(() => expect(tile(T.figures.turn)).toMatch(/90/));
    expect(tile(T.figures.believed)).toMatch(/37/);
    expect(tile(T.figures.ratio)).toMatch(/2\.00/);
  });

  it("lets an eye closer than D₀ see the window turn, and a rectangle turn as it turns", async () => {
    renderWithProviders(<TrapezoidPage />);
    await screen.findByRole("img", { name: T.view_true });
    setSlider(T.change.distance, "0.8");
    expect(await screen.findByText(T.status.turns)).toBeInTheDocument();
    await waitFor(() => expect(sliderText(T.change.distance)).toMatch(/^0\.80\b/));
    setSlider(T.change.distance, "1.2");
    expect(await screen.findByText(T.status.swings)).toBeInTheDocument();
    setSlider(T.change.taper, "1");
    expect(await screen.findByText(T.status.rectangle)).toBeInTheDocument();
  });

  it("turns faster at a higher speed", async () => {
    renderWithProviders(<TrapezoidPage />);
    await screen.findByRole("img", { name: T.view_true });
    setSlider(T.play.rpm, "10");
    await waitFor(() => expect(tile(T.figures.period)).toMatch(/6\.0/));
  });
});

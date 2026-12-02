/**
 * Decay with dice against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the box waiting with its hundred dice, the
 * half-life held back until half are gone, the exhibit's run thrown to its
 * end, a new run, and a new box.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, showAnswer } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { DecayPage } from "./decay-page";
import { useTried } from "./tried";

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

const caption = (dice: number, sides: number, run: number) =>
  E.decay.play.caption
    .replace("{{dice}}", String(dice))
    .replace("{{die}}", E.decay.change.die_option.replace("{{sides}}", String(sides)))
    .replace("{{run}}", String(run));

const status = (thrown: number, out: number, left: number) =>
  E.decay.play.status
    .replace("{{throw}}", String(thrown))
    .replace("{{out}}", String(out))
    .replace("{{left}}", String(left));

const throwOnce = () => fireEvent.click(screen.getByRole("button", { name: E.decay.play.once }));

describe("decay with dice", () => {
  it("waits with a hundred dice in the box, the half-life held back, every equation explained", async () => {
    renderWithProviders(<DecayPage />);
    expect(await screen.findByRole("img", { name: E.decay.view })).toBeInTheDocument();
    expect(screen.getByText(E.decay.play.waiting.replace("{{dice}}", "100"))).toBeInTheDocument();
    expect(screen.getByText(caption(100, 6, 1))).toBeInTheDocument();
    expect(screen.queryByText(E.decay.figures.half_life)).not.toBeInTheDocument();
    // Five in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(13);
    showAnswer();
    expect(screen.getByText(E.decay.figures.half_life)).toBeInTheDocument();
  });

  it("throws the engine's run one throw at a time, and lets the answer out once half the dice are gone", async () => {
    renderWithProviders(<DecayPage />);
    await screen.findByRole("img", { name: E.decay.view });
    // The exhibit's run from the seed 1907: 100, 88, 78, 63, 51, 44, …
    for (let k = 0; k < 4; k++) throwOnce();
    expect(screen.getByText(status(4, 12, 51))).toBeInTheDocument();
    expect(screen.queryByText(E.decay.figures.half_life)).not.toBeInTheDocument();
    throwOnce();
    expect(screen.getByText(status(5, 7, 44))).toBeInTheDocument();
    expect(screen.getByText(E.decay.figures.half_life)).toBeInTheDocument();
    expect(screen.getByText(E.decay.play.expected)).toBeInTheDocument();
  });

  it("throws to the end: the box empty after 23 throws, a die staying 6.19 on average", async () => {
    renderWithProviders(<DecayPage />);
    await screen.findByRole("img", { name: E.decay.view });
    fireEvent.click(screen.getByRole("button", { name: E.decay.play.all }));
    expect(
      screen.getByText(E.decay.play.done_other.replace("{{throws}}", "23").replace("{{stay}}", "6.19")),
    ).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: E.decay.play.once })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: E.decay.play.again }));
    expect(screen.getByText(E.decay.play.waiting.replace("{{dice}}", "100"))).toBeInTheDocument();
  });

  it("starts the next run from the next seed, and a new box waits for its first throw", async () => {
    renderWithProviders(<DecayPage />);
    await screen.findByRole("img", { name: E.decay.view });
    fireEvent.click(screen.getByRole("button", { name: E.decay.play.new }));
    expect(screen.getByText(caption(100, 6, 2))).toBeInTheDocument();
    setSlider(E.decay.change.dice, "1000");
    expect(await screen.findByText(caption(1000, 6, 2))).toBeInTheDocument();
    expect(screen.getByText(E.decay.play.waiting.replace("{{dice}}", "1000"))).toBeInTheDocument();
    fireEvent.click(screen.getByRole("radio", { name: E.decay.change.die_option.replace("{{sides}}", "20") }));
    expect(await screen.findByText(caption(1000, 20, 2))).toBeInTheDocument();
    setSlider(E.decay.change.marked, "3");
    expect(
      screen.getByText(
        E.decay.change.status
          .replace("{{faces}}", E.decay.change.faces_range.replace("{{from}}", "18").replace("{{to}}", "20"))
          .replace("{{p}}", "0.150"),
      ),
    ).toBeInTheDocument();
  });
});

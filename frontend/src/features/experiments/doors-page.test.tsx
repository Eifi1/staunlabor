/**
 * The three doors against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): three closed doors and the chances held back,
 * a door picked and the host's goat shown as the engine deals the game
 * (`engine-cases.json`), staying and the car, a new game, a hundred games at a
 * press letting the chances out, a host who opens at random showing the car,
 * and a check case's "Set it up".
 */
import { beforeEach, describe, expect, it } from "vitest";
import { fireEvent, screen, within } from "@testing-library/react";
import { E, legends, mockExperiments, showAnswer } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { formatNumber } from "@/shared/lib/format";
import { DoorsPage } from "./doors-page";
import cases from "./simulate/engine-cases.json";
import { useTried } from "./tried";

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

const D = E.doors;
const P = D.play;
const fill = (text: string, values: Record<string, string | number>) =>
  Object.entries(values).reduce((out, [key, value]) => out.replaceAll(`{{${key}}}`, String(value)), text);
const door = (label: string, n: number) => fill(label, { door: n });

/** The engine's first game of the exhibit's seed, three doors, with the reader's `pick`. */
const dealt = (host: string, pick: number) => {
  const found = cases.doors.games.find(
    (g) => g.doors === 3 && g.opened === 1 && g.host === host && g.seed === 1975 && g.index === 0 && g.pick === pick,
  );
  expect(found).toBeDefined();
  return found!.game;
};

const ready = () => screen.findByRole("group", { name: D.view });

/** A figure tile's text, found by its label: the label and the number beside it. */
function tile(label: string): string {
  let node: HTMLElement | null = screen.getByText(label);
  while (node && !/\d/.test(node.textContent ?? "")) node = node.parentElement;
  return node?.textContent ?? "";
}

describe("the three doors", () => {
  it("shows three closed doors and holds back the chances, every equation explained", async () => {
    renderWithProviders(<DoorsPage />);
    await ready();
    expect(screen.getByText(P.pick)).toBeInTheDocument();
    for (const n of [1, 2, 3]) expect(screen.getByRole("button", { name: door(D.door_closed, n) })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: P.stay })).toBeDisabled();
    expect(screen.queryByText(D.figures.p_switch)).not.toBeInTheDocument();
    // Five in the model, two in how it is computed, five check cases.
    expect(legends()).toHaveLength(12);
    showAnswer();
    expect(screen.getByText(D.figures.p_switch)).toBeInTheDocument();
    expect(screen.getByText(D.many.expected)).toBeInTheDocument();
  });

  it("opens a goat's door as the engine deals the game, and shows the car to the reader who stays", async () => {
    renderWithProviders(<DoorsPage />);
    await ready();
    const game = dealt("knows", 0);
    fireEvent.click(screen.getByRole("button", { name: door(D.door_closed, 1) }));
    const opened = game.opened[0] + 1;
    expect(screen.getByText(fill(P.shown_door, { pick: 1, opened }))).toBeInTheDocument();
    expect(screen.getByRole("img", { name: door(D.door_goat, opened) })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: door(D.door_mine, 1) })).toBeInTheDocument();
    // The engine's car is behind the pick: staying wins this one.
    expect(game.car).toBe(0);
    fireEvent.click(screen.getByRole("button", { name: P.stay }));
    expect(screen.getByText(fill(P.won_stay, { door: 1 }))).toBeInTheDocument();
    expect(screen.getByRole("img", { name: door(D.door_car, 1) })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: P.new }));
    expect(screen.getByText(P.pick)).toBeInTheDocument();
    expect(screen.getByText(fill(P.caption, { game: 2 }))).toBeInTheDocument();
  });

  it("switches to the door left closed and loses the game whose car was behind the pick", async () => {
    renderWithProviders(<DoorsPage />);
    await ready();
    const game = dealt("knows", 0);
    fireEvent.click(screen.getByRole("button", { name: door(D.door_closed, 1) }));
    fireEvent.click(screen.getByRole("button", { name: door(D.door_closed, game.switch + 1) }));
    expect(screen.getByText(fill(P.lost_switch, { door: game.switch + 1, car: 1 }))).toBeInTheDocument();
  });

  it("plays a hundred games at a press as the engine plays them, and lets the chances out", async () => {
    renderWithProviders(<DoorsPage />);
    await ready();
    fireEvent.click(screen.getByRole("button", { name: fill(D.many.play, { batch: "100" }) }));
    const run = cases.doors.runs.find((r) => r.doors === 3 && r.host === "knows" && r.seed === 1975)!.run as {
      switch: number[];
      counted: number[];
    };
    const share = formatNumber((100 * run.switch[99]) / run.counted[99], 1, "en");
    expect(tile(D.figures.switch)).toContain(share);
    expect(screen.getByText(D.figures.p_switch)).toBeInTheDocument();
    expect(screen.getByText(D.many.expected)).toBeInTheDocument();
  });

  it("lets a host who opens at random show the car, and does not count that game", async () => {
    renderWithProviders(<DoorsPage />);
    await ready();
    fireEvent.click(
      within(screen.getByRole("radiogroup", { name: D.setting.host })).getByRole("radio", { name: D.setting.random }),
    );
    const game = dealt("random", 2);
    expect(game.void).toBe(true);
    fireEvent.click(screen.getByRole("button", { name: door(D.door_closed, 3) }));
    expect(screen.getByText(fill(P.void_door, { pick: 3, opened: game.car + 1 }))).toBeInTheDocument();
    expect(screen.getByRole("button", { name: P.switch })).toBeDisabled();
    expect(screen.getByText(D.tally.void)).toBeInTheDocument();
  });

  it("sets ten doors up for a check case, all but one opened", async () => {
    renderWithProviders(<DoorsPage />);
    await ready();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(5);
    fireEvent.click(buttons[2]);
    expect(await screen.findByRole("button", { name: door(D.door_closed, 10) })).toBeInTheDocument();
    const opened = screen.getByRole("radiogroup", { name: D.setting.opened });
    expect(within(opened).getByRole("radio", { name: D.setting.all })).toBeChecked();
  });
});

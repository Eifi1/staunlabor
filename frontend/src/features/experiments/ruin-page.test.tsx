/**
 * Whoever has less is likelier to lose against a mocked engine whose defaults
 * are the real engine's (`src/test/experiments.ts`), the chances and the games
 * the port's (held to the engine by `simulate.test.ts`): the drawings and every
 * equation explained, 25 % at first; a wheel's zero and everything staked; a
 * hundred games at once, counted at both ends; other purses starting the games
 * anew; the check cases' "Set it up"; a restart with other tosses; and the
 * preview.
 *
 * The page is read for a reader who asked for reduced motion, for whom the game
 * does not start by itself, so no frame has to be waited for.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { RuinPage, RuinPreview } from "./ruin-page";
import { START_SEED, begin, toss, type Table } from "./simulate/ruin";

const X = E.ruin;
const P = X.play;
const PAGE: Table = { mine: 10, other: 30, coin: "fair", stake: "one" };
const fill = (line: string, values: Record<string, string | number>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, String(value)), line);
const ready = () => screen.findByRole("img", { name: X.view_game });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
/** A choice of a toggle group, whichever role the kit gives it. */
const choose = (name: string) => {
  const option = screen
    .getAllByText(name)
    .map((element) => element.closest("button"))
    .find((button) => button !== null);
  act(() => fireEvent.click(option!));
};
const fair = (chance: string) => fill(P.status.fair, { coin: P.coins.fair, chance });
const unfair = (coin: string, chance: string, share: string, staked: string, lost: string) =>
  fill(P.status.unfair, { coin, chance, fair: share, staked, lost });

/** The page's games from `seed` until `count` have ended. */
function played(table: Table, seed: number, count: number) {
  let run = begin(table, seed);
  while (run.games < count) run = toss(table, run);
  return run;
}

beforeEach(() => {
  mockExperiments();
  // jsdom has no matchMedia; here it answers as a reader's browser who asked for reduced motion.
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: query === "(prefers-reduced-motion: reduce)",
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  }));
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("whoever has less is likelier to lose", () => {
  it("draws the game, the chances and the trick, every equation explained, 25 % at first", async () => {
    renderWithProviders(<RuinPage />);
    await ready();
    for (const name of [X.view_chance, X.view_finer]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Five in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    expect(screen.getByText(fair("25.0"))).toBeInTheDocument();
    expect(screen.getByText(P.tally_none)).toBeInTheDocument();
    expect(screen.queryByText(P.ceiling)).not.toBeInTheDocument();
  });

  it("falls to 9.3 % on red, and to 23.7 % with everything staked", async () => {
    renderWithProviders(<RuinPage />);
    await ready();
    choose(P.coins.zero);
    expect(await screen.findByText(unfair(P.coins.zero, "9.3", "25.0", "232", "6.27"))).toBeInTheDocument();
    expect(screen.getByText(P.ceiling)).toBeInTheDocument();
    choose(P.stakes.all);
    expect(await screen.findByText(unfair(P.coins.zero, "23.7", "25.0", "19.7", "0.53"))).toBeInTheDocument();
    expect(screen.queryByText(P.ceiling)).not.toBeInTheDocument();
  });

  it("plays a hundred games at once and counts them at both ends, others after a restart", async () => {
    renderWithProviders(<RuinPage />);
    await ready();
    press(P.more);
    const first = played(PAGE, START_SEED, 100);
    expect(await screen.findByText(fill(X.scene.top, { n: first.won }))).toBeInTheDocument();
    expect(screen.getByText(fill(X.scene.foot, { n: 100 - first.won }))).toBeInTheDocument();
    expect(screen.getByText(fill(X.scene.over, { n: first.rounds }))).toBeInTheDocument();
    press("Start again");
    expect(await screen.findByText(P.tally_none)).toBeInTheDocument();
    press(P.more);
    const second = played(PAGE, START_SEED + 1, 100);
    expect(await screen.findByText(fill(X.scene.top, { n: second.won }))).toBeInTheDocument();
  });

  it("starts the games anew for other purses", async () => {
    renderWithProviders(<RuinPage />);
    await ready();
    press(P.more);
    setSlider(P.mine, 30);
    expect(await screen.findByText(fair("50.0"))).toBeInTheDocument();
    expect(screen.getByText(P.tally_none)).toBeInTheDocument();
    expect(screen.getByText(fill(X.scene.mine, { n: 30 }))).toBeInTheDocument();
  });

  it("sets up the checks: the wheel at twenty against sixty, and everything on red at one against seven", async () => {
    renderWithProviders(<RuinPage />);
    await ready();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    await waitFor(() => expect(screen.getByText(fill(X.scene.other, { n: 60 }))).toBeInTheDocument());
    expect(screen.getByText(new RegExp(`^${P.coins.zero}: .* 2\\.6 %`))).toBeInTheDocument();
    act(() => fireEvent.click(buttons[4]));
    await waitFor(() => expect(screen.getByText(fill(X.scene.other, { n: 7 }))).toBeInTheDocument());
    expect(screen.getByText(new RegExp(`^${P.coins.zero}: .* 11\\.5 %`))).toBeInTheDocument();
  });

  it("previews a game after 43 others, no controls", async () => {
    renderWithProviders(<RuinPreview paused />);
    await ready();
    expect(screen.getByText(fill(X.scene.top, { n: played(PAGE, START_SEED, 43).won }))).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

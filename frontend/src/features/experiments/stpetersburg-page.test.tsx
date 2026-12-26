/**
 * The page of "What is this game worth?" against the engine's defaults (`src/test/experiments.ts`): the drawings and every
 * equation explained; one game more, with its tosses drawn; a stake above and one below what the games paid; many games running
 * and a restart; other tosses; the bank and the wealth; the check cases' "Set it up"; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { formatNumber } from "@/shared/lib/format";
import { StpetersburgPage, StpetersburgPreview } from "./stpetersburg-page";
import { STEPS, bankValue, price, run, tosses } from "./simulate/stpetersburg";
import { useTried } from "./tried";

const X = E.stpetersburg;
const P = X.play;
const fill = (text: string, values: Record<string, string>) =>
  Object.entries(values).reduce((line, [key, value]) => line.replace(`{{${key}}}`, value), text);
const n = (value: number, digits = 0) => formatNumber(value, digits, "en");
const ready = () => screen.findByRole("img", { name: X.view.game });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
/** The page's own line among the status regions (the stat tiles have empty ones). */
const says = (line: string) =>
  waitFor(() => expect(screen.getAllByRole("status").map((element) => element.textContent)).toContain(line));

/** What the line says after `games` games of `seed` with `stake` francs a game. */
function line(seed: number, games: number, stake: number): string {
  const { total } = run(seed, games);
  const balance = total - stake * games;
  const key = balance > 0 ? "won" : balance < 0 ? "lost" : "even";
  const values = { games: n(games), mean: n(total / games, 2), stake: n(stake), balance: n(Math.abs(balance)) };
  return fill(P.status[key], values);
}

/** Steps the browser's frames by hand: `play(n)` plays `n` frames of a twentieth of a second. */
function frames() {
  let next: FrameRequestCallback | null = null;
  let now = 1000;
  vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => {
    next = callback;
    return 1;
  });
  vi.stubGlobal("cancelAnimationFrame", () => {
    next = null;
  });
  return (count: number) => {
    for (let i = 0; i < count; i += 1) {
      act(() => {
        const callback = next;
        next = null;
        now += 50;
        callback?.(now);
      });
    }
  };
}

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});
afterEach(() => vi.unstubAllGlobals());

describe("what is this game worth", () => {
  it("shows the first game, the shares and the worth, every equation explained", async () => {
    renderWithProviders(<StpetersburgPage />);
    expect(await ready()).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view.steps })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view.worth })).toBeInTheDocument();
    // Four in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    await says(line(1713, 1, 20));
  });

  it("plays one game more at a press and draws its tosses", async () => {
    renderWithProviders(<StpetersburgPage />);
    await ready();
    for (let game = 2; game <= 5; game += 1) press(P.one);
    await says(line(1713, 5, 20));
    expect(tosses(1713, 5)).toBe(3);
    expect(screen.getAllByTestId("toss")).toHaveLength(3);
  });

  it("says whether the stake was too high, too low or just what the games paid", async () => {
    renderWithProviders(<StpetersburgPage />);
    await ready();
    setSlider(P.stake, "1");
    await says(line(1713, 1, 1));
    // The first game pays two francs.
    setSlider(P.stake, "2");
    await says(fill(P.status.even, { games: "1", mean: "2.00", stake: "2" }));
    setSlider(P.stake, "3");
    await says(line(1713, 1, 3));
  });

  it("runs on from step to step, holds still at a press, and starts again from the first game", async () => {
    const play = frames();
    renderWithProviders(<StpetersburgPage />);
    await ready();
    press(PLAY.start);
    await says(P.status.running);
    play(20);
    press(PLAY.pause);
    const shown = screen
      .getAllByRole("status")
      .map((element) => element.textContent ?? "")
      .join(" ");
    expect(STEPS.slice(2, 14).some((games) => shown.includes(line(1713, games, 20)))).toBe(true);
    press(P.other);
    await says(line(1714, 1, 20));
  });

  it("holds still once the reader is in the field of the games", async () => {
    frames();
    renderWithProviders(<StpetersburgPage />);
    await ready();
    press(PLAY.start);
    act(() => fireEvent.focus(screen.getByRole("textbox", { name: P.games })));
    expect(screen.queryByRole("button", { name: PLAY.pause })).not.toBeInTheDocument();
  });

  it("names the worth of a game for another bank and another purse", async () => {
    renderWithProviders(<StpetersburgPage />);
    await ready();
    const text = () => document.body.textContent ?? "";
    expect(text()).toContain(fill(X.worth.says_bank, { value: n(bankValue(1e6), 2) }));
    expect(text()).toContain(fill(X.worth.says_wealth, { value: n(price(1000), 2) }));
  });

  it("sets up the check cases", async () => {
    renderWithProviders(<StpetersburgPage />);
    await ready();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[2]));
    expect(document.body.textContent).toContain(fill(X.worth.says_bank, { value: "12.00" }));
    act(() => fireEvent.click(buttons[3]));
    await says(line(1713, 1, 5));
    act(() => fireEvent.click(buttons[5]));
    await says(line(1713, 2048, 5));
  });

  it("previews the games, no controls", async () => {
    renderWithProviders(<StpetersburgPreview paused />);
    expect(await ready()).toBeInTheDocument();
    expect(screen.getByText(fill(X.view.number, { game: "4,096" }))).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

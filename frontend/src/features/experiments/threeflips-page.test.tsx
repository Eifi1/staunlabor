/**
 * The page of "Which three come first?" against the engine's defaults (`src/test/experiments.ts`): the drawings and every equation
 * explained; the coins tossed one by one until a game is won, and the next game; another row named and the page's answer to it; an
 * answer of one's own; many games running, holding still and starting again with other tosses; the check cases' "Set it up"; and
 * the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { formatNumber } from "@/shared/lib/format";
import { MOST_GAMES, STEPS, match, tosses } from "./simulate/threeflips";
import { ThreeflipsPage, ThreeflipsPreview } from "./threeflips-page";
import { useTried } from "./tried";

const X = E.threeflips;
const P = X.play;
const SEED = 1969;
const plain = (text: string | null) => (text ?? "").replaceAll("\u00a0", " ");
const fill = (text: string, values: Record<string, string>) =>
  plain(Object.entries(values).reduce((line, [key, value]) => line.replace(`{{${key}}}`, value), text));
const n = (value: number) => formatNumber(value, 0, "en");
const ready = () => screen.findByRole("img", { name: X.view.game });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
/** What the status regions say (the stat tiles have empty ones). */
const lines = () => screen.getAllByRole("status").map((element) => plain(element.textContent));
const says = (line: string) => waitFor(() => expect(lines()).toContain(line));

/** What the line says once game `games` is over. English writes its coins H and T, as the engine does. */
function line(games: number, first = "HHT", second = "THH", seed = SEED): string {
  const row = tosses(seed, games, first, second);
  const won = match(seed, games, first, second).won;
  const winner = row.slice(-3);
  const values = { game: n(games), toss: n(row.length), row: winner, you: n(games - won), other: n(won) };
  return fill(winner === second ? P.status.second : P.status.first, values);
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

describe("which three come first", () => {
  it("shows the two rows before the first toss, every equation explained", async () => {
    renderWithProviders(<ThreeflipsPage />);
    const drawing = await ready();
    expect(screen.getByRole("img", { name: X.view.circle })).toBeInTheDocument();
    expect(within(drawing).queryAllByTestId("toss")).toHaveLength(0);
    // Five in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    await says(fill(P.status.start, { game: "1" }));
  });

  it("tosses one coin at a press until a row is there, then begins the next game", async () => {
    renderWithProviders(<ThreeflipsPage />);
    const drawing = await ready();
    const first = tosses(SEED, 1, "HHT", "THH");
    for (let toss = 1; toss < first.length; toss += 1) press(P.one);
    await says(fill(P.status.open, { game: "1", toss: n(first.length - 1) }));
    press(P.one);
    await says(line(1));
    expect(
      within(drawing)
        .getAllByTestId("toss")
        .map((coin) => coin.textContent),
    ).toEqual([...first]);
    press(P.one);
    await says(fill(P.status.open, { game: "2", toss: "1" }));
  });

  it("answers another row by its rule and lets the reader choose the answer", async () => {
    renderWithProviders(<ThreeflipsPage />);
    await ready();
    const picked = (label: string, row: string) => screen.getByRole("button", { name: `${label}: ${row}` });
    act(() => fireEvent.click(picked(P.first, "HTH")));
    expect(picked(P.first, "HTH")).toHaveAttribute("aria-pressed", "true");
    expect(picked(P.second, "HHT")).toHaveAttribute("aria-pressed", "true");
    expect(picked(P.second, "HTH")).toBeDisabled();
    act(() => fireEvent.click(picked(P.second, "TTT")));
    // The slider's track is logarithmic, so the number is typed.
    const games = screen.getByRole("textbox", { name: P.games });
    fireEvent.change(games, { target: { value: "25" } });
    fireEvent.blur(games);
    await says(line(25, "HTH", "TTT"));
  });

  it("runs on from step to step, holds still at a press, and tosses anew", async () => {
    const play = frames();
    renderWithProviders(<ThreeflipsPage />);
    await ready();
    press(PLAY.start);
    await says(P.status.running);
    play(40);
    press(PLAY.pause);
    expect(STEPS.slice(1, 8).some((games) => lines().includes(line(games)))).toBe(true);
    press(P.other);
    await says(fill(P.status.start, { game: "1" }));
    const toss = tosses(SEED + 1, 1, "HHT", "THH");
    for (let i = 0; i < toss.length; i += 1) press(P.one);
    await says(line(1, "HHT", "THH", SEED + 1));
  });

  it("stops at the last game", async () => {
    renderWithProviders(<ThreeflipsPage />);
    await ready();
    setSlider(P.games, String(MOST_GAMES));
    await says(line(MOST_GAMES));
    expect(screen.getByRole("button", { name: P.one })).toBeDisabled();
  });

  it("sets up the check cases", async () => {
    renderWithProviders(<ThreeflipsPage />);
    await ready();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[2]));
    await says(line(1, "HTT", "THT"));
    act(() => fireEvent.click(buttons[5]));
    await says(line(4096, "HTT", "HHT"));
  });

  it("previews the games, no controls", async () => {
    renderWithProviders(<ThreeflipsPreview paused />);
    const drawing = await ready();
    const toss = tosses(SEED, STEPS[7], "HHT", "THH").length;
    expect(plain(drawing.textContent)).toContain(fill(X.view.tosses, { game: n(STEPS[7]), toss: n(toss) }));
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

/**
 * The page of "Good odds, too much staked" against the engine's defaults (`src/test/experiments.ts`): the drawings and every equation
 * explained; the tosses running, held and begun again; another share and other luck; the sentence on the long run in each of its
 * cases; the check cases' "Set it up"; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { formatNumber } from "@/shared/lib/format";
import { HowmuchbetPage, HowmuchbetPreview } from "./howmuchbet-page";
import { figures, table, tossesWon } from "./simulate/howmuchbet";
import { useTried } from "./tried";

const X = E.howmuchbet;
const P = X.play;
const START = { chance_pct: 60, share_pct: 50, tosses: 0, seed: 1956 };
const fill = (text: string, values: Record<string, string>) =>
  Object.entries(values).reduce((line, [key, value]) => line.replace(`{{${key}}}`, value), text);
const ready = () => screen.findByRole("img", { name: X.view.players });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
/** The page's own line among the status regions (the stat tiles have empty ones). */
const says = (line: string) =>
  waitFor(() => expect(screen.getAllByRole("status").map((element) => element.textContent)).toContain(line));

/** What the line says after the tosses of `change`. */
function line(change: Partial<typeof START>): string {
  const setup = { ...START, ...change };
  const { ahead, broke } = table(setup, tossesWon(setup.seed, setup.chance_pct));
  return fill(P.status.after, {
    tosses: String(setup.tosses),
    players: "100",
    ahead: String(ahead),
    broke: String(broke),
  });
}

/** The sentence on the long run, in case `key`. */
function verdict(key: keyof typeof P.verdict, chance_pct: number, share_pct: number): string {
  const { growth_pct } = figures({ ...START, chance_pct, share_pct });
  return fill(P.verdict[key], {
    share: String(share_pct),
    chance: String(chance_pct),
    growth: formatNumber(Math.abs(growth_pct), 2, "en"),
  });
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

describe("good odds, too much staked", () => {
  it("shows a hundred players before the first toss, every equation explained", async () => {
    renderWithProviders(<HowmuchbetPage />);
    expect(await ready()).toBeInTheDocument();
    expect(screen.getAllByTestId("player")).toHaveLength(100);
    expect(screen.getByRole("img", { name: X.view.growth })).toBeInTheDocument();
    // Five in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    await says(fill(P.status.start, { players: "100" }));
  });

  it("runs the tosses, holds still at a press, and begins again", async () => {
    const play = frames();
    renderWithProviders(<HowmuchbetPage />);
    await ready();
    press(PLAY.start);
    await says(P.status.running);
    play(20);
    press(PLAY.pause);
    const shown = screen
      .getAllByRole("status")
      .map((element) => element.textContent)
      .join(" ");
    const reached = Array.from({ length: 10 }, (_, i) => line({ tosses: 3 * (i + 1) }));
    expect(reached.some((sentence) => shown.includes(sentence))).toBe(true);
    // Begun again it runs at once; held before the next toss, nobody has tossed yet.
    press(PLAY.restart);
    await says(P.status.running);
    press(PLAY.pause);
    await says(fill(P.status.start, { players: "100" }));
  });

  it("holds still once the reader is in the field of the tosses", async () => {
    frames();
    renderWithProviders(<HowmuchbetPage />);
    await ready();
    press(PLAY.start);
    act(() => fireEvent.focus(screen.getByRole("textbox", { name: P.tosses })));
    expect(screen.queryByRole("button", { name: PLAY.pause })).not.toBeInTheDocument();
  });

  it("plays the same luck with another share, and other luck at a press", async () => {
    renderWithProviders(<HowmuchbetPage />);
    await ready();
    setSlider(P.tosses, 300);
    await says(line({ tosses: 300 }));
    setSlider(P.share, 20);
    await says(line({ tosses: 300, share_pct: 20 }));
    press(P.other);
    await says(line({ tosses: 300, share_pct: 20, seed: 1957 }));
  });

  it("says what each share does in the long run", async () => {
    renderWithProviders(<HowmuchbetPage />);
    await ready();
    const text = () => document.body.textContent ?? "";
    expect(text()).toContain(verdict("shrinks", 60, 50));
    const cases = [
      [0, "nothing"],
      [10, "less"],
      [20, "best"],
      [30, "more"],
      [100, "all"],
    ] as const;
    for (const [share, key] of cases) {
      setSlider(P.share, share);
      await waitFor(() => expect(text()).toContain(verdict(key, 60, share)));
    }
    setSlider(P.chance, 51);
    setSlider(P.share, 4);
    await waitFor(() => expect(text()).toContain(verdict("still", 51, 4)));
  });

  it("sets up the check cases", async () => {
    renderWithProviders(<HowmuchbetPage />);
    await ready();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    expect(document.body.textContent).toContain(verdict("best", 53, 6));
    act(() => fireEvent.click(buttons[3]));
    await says(line({ tosses: 5, share_pct: 100 }));
    act(() => fireEvent.click(buttons[4]));
    await says(line({ tosses: 300, share_pct: 20 }));
  });

  it("previews the players, no controls", async () => {
    renderWithProviders(<HowmuchbetPreview paused />);
    expect(await ready()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

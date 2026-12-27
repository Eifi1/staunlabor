/**
 * The page of six numbers and a lucky one against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the slip, the ranks and the chart, every equation explained; a year played, as the port plays
 * it; a slip with a number missing, which does not play; the jackpot, for a slip marked with the seed's first draw; the check
 * cases' "Set it up"; the preview.
 *
 * Read for a reader who asked for reduced motion, for whom one press plays one second's draws at once, so no frame has to be
 * waited for. The page's seed comes from `Math.random`, held here to one half.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, within } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { formatNumber } from "@/shared/lib/format";
import { E, legends, mockExperiments } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { LotteryPage, LotteryPreview } from "./lottery-page";
import { advance, figures, fresh, type Play, type Tip } from "./simulate/lottery";

const X = E.lottery;
const P = X.play;
const SEED = 2 ** 31;
const START = { numbers: [3, 12, 17, 26, 34, 41], lucky: 5 };
/** Found as the library reads a text: its hard spaces as plain ones. */
const plain = (text: string) => text.replace(/\u00a0/g, " ");
const fill = (line: string, values: Record<string, string>) =>
  plain(Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line));
const played = (tip: Tip, draws: number) => advance(tip, fresh(tip), draws);
const says = (line: string, play: Play) => {
  const shown = figures(play);
  return fill(line, {
    years: formatNumber(shown.years, shown.years < 100 ? 1 : 0, "en"),
    staked: formatNumber(shown.staked_chf, 0, "en"),
    won: formatNumber(shown.won_chf, 0, "en"),
  });
};
const slip = async () => within(await screen.findByRole("group", { name: X.view_ticket }));
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const number = (n: number) => fill(P.number, { number: String(n) });
const lucky = (n: number) => fill(P.lucky, { number: String(n) });

beforeEach(() => {
  mockExperiments();
  vi.spyOn(Math, "random").mockReturnValue(0.5);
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
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("six numbers and a lucky one", () => {
  it("shows the slip, the ranks and the chart, every equation explained, and has drawn nothing", async () => {
    renderWithProviders(<LotteryPage />);
    const view = await slip();
    expect(view.getAllByRole("button")).toHaveLength(48);
    expect(view.getAllByRole("button", { pressed: true })).toHaveLength(7);
    expect(screen.getByRole("img", { name: X.view_wait })).toBeInTheDocument();
    expect(screen.getByRole("cell", { name: "31,474,716" })).toBeInTheDocument();
    // Three in the model, one in how it is computed, one in the trick, six check cases.
    expect(legends()).toHaveLength(11);
    expect(screen.getByText(plain(P.status.guess))).toBeInTheDocument();
  });

  it("plays a year as the port plays it", async () => {
    renderWithProviders(<LotteryPage />);
    await slip();
    press(PLAY.start);
    const line = says(P.status.paused, played({ ...START, seed: SEED }, 104));
    expect(await screen.findByText(line)).toBeInTheDocument();
  });

  it("does not play while a number is missing", async () => {
    renderWithProviders(<LotteryPage />);
    const view = await slip();
    act(() => fireEvent.click(view.getByRole("button", { name: number(3) })));
    expect(screen.getByText(fill(P.status.choose, { numbers: "1", lucky: "0" }))).toBeInTheDocument();
    expect(screen.getByRole("button", { name: PLAY.start })).toBeDisabled();
    act(() => fireEvent.click(view.getByRole("button", { name: number(4) })));
    expect(screen.getByText(plain(P.status.guess))).toBeInTheDocument();
    // A seventh number is not taken.
    act(() => fireEvent.click(view.getByRole("button", { name: number(5) })));
    expect(view.getByRole("button", { name: number(5) })).toHaveAttribute("aria-pressed", "false");
  });

  it("stops at the jackpot", async () => {
    renderWithProviders(<LotteryPage />);
    const view = await slip();
    const first = played({ ...START, seed: SEED }, 1);
    press(P.clear);
    for (const n of first.drawn) act(() => fireEvent.click(view.getByRole("button", { name: number(n) })));
    act(() => fireEvent.click(view.getByRole("button", { name: lucky(first.drawn_lucky) })));
    press(PLAY.start);
    const jackpot = played({ numbers: first.drawn, lucky: first.drawn_lucky, seed: SEED }, 104);
    expect(jackpot.draws).toBe(1);
    expect(await screen.findByText(says(P.status.jackpot, jackpot))).toBeInTheDocument();
  });

  it("sets up the sixty years of the last example", async () => {
    renderWithProviders(<LotteryPage />);
    await slip();
    press(P.row);
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[5]));
    const line = says(P.status.paused, played({ ...START, seed: 2349 }, 6240));
    expect(await screen.findByText(line)).toBeInTheDocument();
  });

  it("previews the slip, no controls", async () => {
    renderWithProviders(<LotteryPreview paused />);
    expect(await screen.findByRole("img", { name: X.view_ticket })).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});

/**
 * The page "Rock, paper, scissors against a notebook" against a mocked engine whose defaults are the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; a round by the reader's hand; the computer's cards, which
 * let him win; the stand-in's ten rounds up to the longest game; a new game; the check cases' "Set it up"; and the preview. The
 * lots are seeded: the games are the same at every run.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { RockpaperPage, RockpaperPreview } from "./rockpaper-page";
import { ITEMS, reply } from "./simulate/rockpaper";

const X = E.rockpaper;
const S = X.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const drawing = () => screen.findByRole("img", { name: X.view_game });
/** The page's own line among the status regions (the stat tiles have empty ones). */
const says = (line: string) =>
  waitFor(() => expect(screen.getAllByRole("status").map((element) => element.textContent)).toContain(line));
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const round = (n: number, you: number, computer: number, ended: "win" | "draw" | "loss", standing: string) =>
  `${fill(S.round, { round: String(n), you: X.items[ITEMS[you]], computer: X.items[ITEMS[computer]], result: S[ended] })} ${standing}`;

beforeEach(() => mockExperiments());
afterEach(() => vi.restoreAllMocks());

describe("rock, paper, scissors against a notebook", () => {
  it("draws its views and explains every equation", async () => {
    renderWithProviders(<RockpaperPage />);
    await drawing();
    expect(screen.getByRole("img", { name: X.view_lead })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_habit })).toBeInTheDocument();
    // Three in the model, one in the trick, six check cases.
    expect(legends()).toHaveLength(10);
    await says(S.start);
  });

  it("answers the reader's throws round by round", async () => {
    renderWithProviders(<RockpaperPage />);
    await drawing();
    press(X.items.rock);
    // The first lot of the page's seed is paper, the second too.
    await says(round(1, 0, 1, "loss", fill(S.computer_within, { lead: "1" })));
    press(X.items.rock);
    await says(round(2, 0, 1, "loss", fill(S.computer_within, { lead: "2" })));
    press(X.items.paper);
    await says(round(3, 1, 1, "draw", fill(S.computer_within, { lead: "2" })));
  });

  it("shows its next throw when asked, and then loses every round", async () => {
    renderWithProviders(<RockpaperPage />);
    await drawing();
    expect(screen.queryByTestId("next")).not.toBeInTheDocument();
    act(() => fireEvent.click(screen.getByRole("switch", { name: X.play.open })));
    expect(screen.getByTestId("next")).toBeInTheDocument();
    const you: number[] = [];
    const computer: number[] = [];
    for (let n = 1; n <= 3; n += 1) {
      const its = reply(you, computer, 2018);
      const yours = (its + 1) % 3;
      press(X.items[ITEMS[yours]]);
      you.push(yours);
      computer.push(its);
      const standing = n < 3 ? S.you_within : S.you_beyond;
      await says(round(n, yours, its, "win", fill(standing, { lead: String(n) })));
    }
  });

  it("lets the stand-in play ten rounds at a press, up to the longest game", async () => {
    renderWithProviders(<RockpaperPage />);
    await drawing();
    press(X.play.ten);
    await says(round(10, 2, 0, "loss", fill(S.computer_within, { lead: "5" })));
    for (let n = 2; n <= 30; n += 1) press(X.play.ten);
    await waitFor(() => expect(screen.getByRole("button", { name: X.play.ten })).toBeDisabled());
    expect(screen.getByRole("button", { name: X.items.rock })).toBeDisabled();
    expect(screen.getAllByRole("status").some((element) => element.textContent?.endsWith(S.full))).toBe(true);
  }, 60_000);

  it("sets up the reader who is all habit, and offers no button where nothing is to be set", async () => {
    renderWithProviders(<RockpaperPage />);
    await drawing();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    // Six cases, the score of another program without a setting.
    expect(buttons).toHaveLength(5);
    act(() => fireEvent.click(buttons[4]));
    await says(round(30, 0, 1, "loss", fill(S.computer_beyond, { lead: "26" })));
    expect(screen.getByRole("slider", { name: X.play.habit })).toHaveValue("100");
  });

  it("previews a game in full swing, no controls", async () => {
    renderWithProviders(<RockpaperPreview paused />);
    expect(await drawing()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

/**
 * The page "The computer that plays by dice" against a mocked engine whose defaults are the real engine's
 * (`src/test/experiments.ts`): its drawings, every equation explained; a stone by tap and by key and the page's answer; the shares
 * over the reader's own columns; a random game shown and gone; the trap, into which even games fall and the tree does not; the page
 * that begins; the check cases' "Set it up"; and the preview. The lots are seeded: the games are the same at every run.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { RandomplayerPage, RandomplayerPreview } from "./randomplayer-page";
import { useTried } from "./tried";

const R = E.randomplayer;
const P = R.play;
const S = P.status;
const plain = (text: string) => text.replace(/\u00a0/g, " ");
const fill = (line: string, values: Record<string, string>) =>
  plain(Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line));
/** The page's own line: the kit's tiles have `status` regions of their own, empty ones. */
const says = (line: string) =>
  waitFor(
    () =>
      expect(screen.getAllByRole("status").map((element) => plain(element.textContent ?? ""))).toContain(plain(line)),
    { timeout: 60_000 },
  );
const grid = () => screen.findByRole("group", { name: R.view_grid });
/** An open column the reader may choose; its name begins with its number. */
const column = (n: number) => screen.getByRole("button", { name: new RegExp(`^Column ${n}, from below`) });
const drop = (n: number) => act(() => fireEvent.click(column(n)));
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const choose = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const outlined = () => screen.queryAllByTestId("chosen").length;

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
  vi.spyOn(Math, "random").mockReturnValue(0.5);
});
afterEach(() => vi.restoreAllMocks());

describe("the computer that plays by dice", () => {
  it("begins with an empty grid, draws its views and explains every equation", async () => {
    renderWithProviders(<RandomplayerPage />);
    await grid();
    expect(screen.getByRole("group", { name: R.view_trap })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: R.view_chart })).toBeInTheDocument();
    // Three in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(10);
    await says(S.your_turn);
    for (let n = 1; n <= 7; n++) expect(column(n)).toBeInTheDocument();
    // The three shares are the trap's; over the empty grid none is shown.
    expect(screen.getAllByTestId("share")).toHaveLength(3);
  }, 60_000);

  it("shows its search as it grows, then answers", async () => {
    renderWithProviders(<RandomplayerPage />);
    await grid();
    drop(4);
    await says(fill(S.thinking, { games: "10" }));
    expect(screen.queryByRole("button", { name: /^Column 4, from below/ })).not.toBeInTheDocument();
    await waitFor(() => expect(outlined()).toBe(1), { timeout: 60_000 });
    await waitFor(() => expect(column(4)).toBeInTheDocument(), { timeout: 60_000 });
    act(() => fireEvent.keyDown(column(1), { key: "Enter" }));
    await says(fill(S.thinking, { games: "10" }));
  }, 180_000);

  it("rolls for the reader's columns when asked, and shows a random game until the next stone", async () => {
    renderWithProviders(<RandomplayerPage />);
    await grid();
    act(() => fireEvent.click(screen.getByRole("switch", { name: P.open })));
    expect(screen.getAllByTestId("share")).toHaveLength(10);
    // The first seed's thousand games: the middle, with 216 of them.
    expect(screen.getByRole("button", { name: /^Column 4,.*62.% won$/ })).toBeInTheDocument();
    // Under the column and in its tile.
    expect(screen.getAllByText("216").length).toBeGreaterThan(0);
    press(P.sample);
    expect(screen.getByTestId("ghosts").children.length).toBeGreaterThanOrEqual(7);
    drop(1);
    expect(screen.queryByTestId("ghosts")).not.toBeInTheDocument();
  }, 180_000);

  it("falls into the trap with even games, and is beaten at once", async () => {
    renderWithProviders(<RandomplayerPage />);
    await grid();
    press(P.trap);
    await says(fill(S.even, { n: "4", share: "58" }));
    await says(fill(S.page_took, { n: "4" }));
    drop(4);
    await says(S.end.you);
    expect(screen.getByTestId("won")).toBeInTheDocument();
    press("Start again");
    await waitFor(() => expect(screen.queryByTestId("won")).not.toBeInTheDocument());
  }, 180_000);

  it("finds the way out of the trap along the tree", async () => {
    renderWithProviders(<RandomplayerPage />);
    await grid();
    press(P.trap);
    choose(P.ways.tree);
    await says(fill(S.tree, { n: "6", games: "951" }));
    await says(fill(S.page_took, { n: "6" }));
  }, 180_000);

  it("lets the page begin, with as many games as chosen", async () => {
    renderWithProviders(<RandomplayerPage />);
    await grid();
    choose("10");
    choose(P.firsts.second);
    await waitFor(() => expect(outlined()).toBe(1), { timeout: 60_000 });
    await waitFor(() => expect(screen.getAllByRole("button", { name: /^Column/ })).toHaveLength(7), {
      timeout: 60_000,
    });
  }, 180_000);

  it("sets a check's grid up with its shares", async () => {
    Element.prototype.scrollIntoView = vi.fn();
    renderWithProviders(<RandomplayerPage />);
    await grid();
    const buttons = screen.getAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    await says(S.your_turn);
    expect(screen.getAllByRole("button", { name: /^Column/ })).toHaveLength(3);
    expect(screen.getByRole("button", { name: /^Column 6,.*93.% won$/ })).toBeInTheDocument();
    act(() => fireEvent.click(buttons[4]));
    expect(screen.getAllByRole("button", { name: /^Column/ })).toHaveLength(2);
    expect(screen.getByRole("button", { name: /^Column 4,.*100.% won$/ })).toBeInTheDocument();
  }, 60_000);

  it("previews a game with the shares over its columns, no controls", async () => {
    renderWithProviders(<RandomplayerPreview paused />);
    await grid();
    expect(screen.getAllByTestId("share")).toHaveLength(7);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});

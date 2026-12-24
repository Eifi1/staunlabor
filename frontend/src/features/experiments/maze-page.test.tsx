/**
 * The page "A hand on the wall" against a mocked engine whose defaults are the real engine's
 * (`src/test/experiments.ts`): its drawings, every equation explained; the hand that comes round
 * its island and the counter that gets out; the ways and the sliders; the reader's own walk by
 * arrow keys and by a tap, also with only what one sees inside; the check cases' "Set it up"; and
 * the preview.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { MazePage, MazePreview } from "./maze-page";
import { useTried } from "./tried";

const M = E.maze;
const S = M.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const statuses = () => screen.getAllByRole("status").map((element) => element.textContent);
const says = (line: string) => waitFor(() => expect(statuses()).toContain(line), { timeout: 60_000 });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const choose = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const picture = () => screen.findByRole("img", { name: M.view_maze });
/** The figure tile with this label. */
const tile = (label: string) => screen.getByText(label).closest(".\\@container")?.textContent ?? "";
/** The compared mazes' row of one way: how many arrived, and the steps. */
const row = (name: string) =>
  within(screen.getByRole("cell", { name }).closest("tr") as HTMLElement)
    .getAllByRole("cell")
    .slice(1)
    .map((cell) => cell.textContent);
const ROUND = fill(S.round_island, { steps: "102", turns: "−4" });

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

describe("a hand on the wall", () => {
  it("begins before the first step, draws its views and explains every equation", async () => {
    renderWithProviders(<MazePage />);
    await picture();
    for (const name of [M.view_share, M.view_trick]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Four in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    await says(S.ready);
    expect(tile(M.play.shortest)).toContain("22");
    expect(tile(M.play.lap)).toContain(fill(M.play.lap_note, { turns: "−4" }));
    expect(tile(M.play.mean)).toContain(M.play.mean_none);
    expect(row(M.play.methods.hand)).toEqual(["24", "117"]);
    expect(row(M.play.methods.pledge)).toEqual(["50", "67"]);
    expect(row(M.play.methods.drunk)).toEqual(["50", "2,190.5"]);
  });

  it("walks the hand once round its island, and the counter out", { timeout: 180_000 }, async () => {
    renderWithProviders(<MazePage />);
    await picture();
    press("Start");
    await says(S.walking);
    await says(ROUND);
    choose(M.play.methods.pledge);
    await says(S.ready);
    press("Start");
    await says(fill(S.there, { steps: "72", shortest: "22" }));
    choose(M.play.methods.water);
    press("Start");
    await says(fill(S.water, { shortest: "22" }));
    press("Start again");
    await says(S.ready);
  });

  it("draws another maze, and fewer islands in a smaller one", async () => {
    renderWithProviders(<MazePage />);
    await picture();
    press(M.play.new);
    expect(tile(M.play.shortest)).toContain("26");
    act(() => setSlider(M.play.side, 4));
    expect(sliderText(M.play.islands)).toContain("1");
    act(() => setSlider(M.play.islands, 0));
    expect(tile(M.play.count)).toContain("100,352");
    expect(tile(M.play.mean)).not.toContain(M.play.mean_none);
    choose(M.play.ways.through);
    choose(M.play.kinds.even);
    await waitFor(() => expect(row(M.play.methods.hand)[0]).toBe("50"));
    expect(screen.getByText(M.play.grown.even)).toBeInTheDocument();
  });

  it("lets the reader walk with the arrow keys, with walls that stop him, and see only what is seen", async () => {
    renderWithProviders(<MazePage />);
    await picture();
    choose(M.play.methods.self);
    await says(S.your_turn);
    const you = () => screen.getByRole("button", { name: M.scene.you });
    // From the heart, cell 105, a wall stands to the east, and the way to the south leads on.
    act(() => fireEvent.keyDown(you(), { key: "ArrowRight" }));
    await says(S.your_turn);
    act(() => fireEvent.keyDown(you(), { key: "ArrowDown" }));
    await says(fill(S.on_your_way, { steps: "1" }));
    expect(screen.getByTestId("flag")).toBeInTheDocument();
    act(() => fireEvent.click(screen.getByRole("switch", { name: M.play.inside })));
    expect(screen.queryByTestId("flag")).toBeNull();
    press("Start again");
    await says(S.your_turn);
  });

  it("sets up a check's maze at a press, walked to its end", async () => {
    Element.prototype.scrollIntoView = vi.fn();
    renderWithProviders(<MazePage />);
    await picture();
    const cards = screen.getAllByRole("button", { name: "Set it up" });
    expect(cards).toHaveLength(6);
    act(() => fireEvent.click(cards[2]));
    await says(ROUND);
    act(() => fireEvent.click(cards[3]));
    expect(tile(M.play.mean)).toContain("241");
    expect(tile(M.play.mean)).toContain(fill(M.play.mean_note, { back: "630" }));
    act(() => fireEvent.click(cards[4]));
    await waitFor(() => expect(tile(M.play.dead_ends)).toContain("29.1%"));
    act(() => fireEvent.click(cards[5]));
    await says(fill(S.water, { shortest: "122" }));
  });

  it("previews the hand's round", async () => {
    renderWithProviders(<MazePreview paused />);
    await picture();
  });
});

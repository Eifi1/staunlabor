/**
 * The page "Who takes the last match" against a mocked engine whose defaults are the real engine's
 * (`src/test/experiments.ts`): its drawings, every equation explained; a whole game won by the good
 * moves and one lost; the keys and the tap that mark matches; the groups; the last match that loses;
 * the page that begins; the check cases' "Set it up"; and the preview.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { NimPage, NimPreview } from "./nim-page";
import { useTried } from "./tried";

const M = E.nim;
const S = M.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const says = (line: string) =>
  waitFor(() => expect(screen.getAllByRole("status").map((element) => element.textContent)).toContain(line), {
    timeout: 60_000,
  });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const choose = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const table = () => screen.findByRole("group", { name: M.view_heaps });
/** The heap's own handle, by its name and what lies in it. */
const heap = (name: string, n: number) =>
  screen.getByRole("slider", { name: fill(M.scene.heap, { heap: name, n: String(n) }) });
const key = (on: Element, name: string) => act(() => fireEvent.keyDown(on, { key: name }));
const tile = (label: string) => screen.getByText(label).closest(".\\@container")?.textContent ?? "";

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

describe("who takes the last match", () => {
  it("begins with 3, 4 and 5, draws its views and explains every equation", async () => {
    renderWithProviders(<NimPage />);
    await table();
    for (const name of [M.view_map, M.trick.view_before, M.trick.view_after]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // Three in the model, three in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    await says(S.your_turn);
    for (const [name, n] of [
      ["A", 3],
      ["B", 4],
      ["C", 5],
    ] as const)
      expect(heap(name, n)).toBeInTheDocument();
    expect(tile(M.play.guess)).toContain("11,340");
    expect(screen.getByRole("button", { name: M.play.take })).toBeDisabled();
  });

  it("is beaten by the good moves, played to the end", { timeout: 180_000 }, async () => {
    renderWithProviders(<NimPage />);
    await table();
    press(M.play.hint_button);
    await says(fill(S.good, { n: "2", heap: "A" }));
    press(M.play.take);
    // 1, 4, 5: no good move for the page, so one match from the largest heap.
    await says(fill(S.page_takes, { n: "1", heap: "C" }));
    await says(fill(S.page_took, { n: "1", heap: "C" }));
    for (let turn = 0; turn < 12 && !screen.queryByText(S.end.wins_you); turn++) {
      await waitFor(() => expect(screen.getByRole("button", { name: M.play.hint_button })).toBeEnabled(), {
        timeout: 60_000,
      });
      press(M.play.hint_button);
      press(M.play.take);
      await waitFor(
        () =>
          expect(
            screen.queryByText(S.end.wins_you) ?? screen.getByRole("button", { name: M.play.hint_button }),
          ).toBeEnabled(),
        { timeout: 60_000 },
      );
    }
    await says(S.end.wins_you);
    press("Start again");
    await says(S.your_turn);
    expect(heap("A", 3)).toBeInTheDocument();
  });

  it("marks matches by the keys and by a tap, and takes them with Enter", async () => {
    renderWithProviders(<NimPage />);
    const drawing = await table();
    const first = heap("A", 3);
    key(first, "ArrowRight");
    key(first, "ArrowRight");
    expect(first).toHaveAttribute("aria-valuetext", fill(M.scene.marked, { n: "2" }));
    key(first, "ArrowLeft");
    expect(first).toHaveAttribute("aria-valuenow", "1");
    key(first, "End");
    expect(first).toHaveAttribute("aria-valuenow", "3");
    key(first, "Home");
    expect(first).toHaveAttribute("aria-valuenow", "0");
    // The view box laid over the drawing's box: 372 wide, three rows from 26 on, 56 apart.
    vi.spyOn(drawing, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, 372, 200));
    // The third match of five: it and the two to its right.
    act(() => fireEvent.click(drawing, { clientX: 40 + 2.5 * 19, clientY: 26 + 2.5 * 56 }));
    expect(heap("C", 5)).toHaveAttribute("aria-valuenow", "3");
    key(heap("C", 5), "Enter");
    expect(heap("C", 2)).toBeInTheDocument();
    // 3, 4, 2: the page leaves 3, 1, 2.
    await says(fill(S.page_takes, { n: "3", heap: "B" }));
  });

  it("lays the heaps out in groups and says where no move is good", async () => {
    renderWithProviders(<NimPage />);
    await table();
    // One odd group in the trick's drawing alone, then in the play's too.
    expect(screen.getAllByTestId("odd")).toHaveLength(1);
    act(() => fireEvent.click(screen.getByRole("switch", { name: M.play.groups })));
    expect(screen.getAllByTestId("odd")).toHaveLength(2);
    expect(tile(M.play.sum)).toContain("2");
    act(() => setSlider(fill(M.play.size, { heap: "A" }), 1));
    expect(screen.getAllByTestId("odd")).toHaveLength(1);
    press(M.play.hint_button);
    await says(S.none);
    await waitFor(() => expect(tile(M.play.guess)).toContain(M.play.guess_never));
  });

  it("lets the page begin, and plays the game that the last match loses", { timeout: 180_000 }, async () => {
    renderWithProviders(<NimPage />);
    await table();
    choose(M.play.firsts.page);
    await says(fill(S.page_takes, { n: "2", heap: "A" }));
    choose(M.play.firsts.you);
    for (const name of ["A", "B", "C"]) act(() => setSlider(fill(M.play.size, { heap: name }), 1));
    choose(M.play.lasts.loses);
    key(heap("A", 1), "ArrowRight");
    key(heap("A", 1), "Enter");
    await says(fill(S.page_took, { n: "1", heap: "B" }));
    key(heap("C", 1), "ArrowRight");
    key(heap("C", 1), "Enter");
    await says(S.end.loses_you);
  });

  it("sets up a check's heaps at a press, laid out in groups", async () => {
    Element.prototype.scrollIntoView = vi.fn();
    renderWithProviders(<NimPage />);
    await table();
    const cards = screen.getAllByRole("button", { name: "Set it up" });
    expect(cards).toHaveLength(6);
    act(() => fireEvent.click(cards[1]));
    press(M.play.hint_button);
    await says(fill(S.good, { n: "10", heap: "C" }));
    act(() => fireEvent.click(cards[4]));
    press(M.play.hint_button);
    await says(fill(S.good, { n: "4", heap: "C" }));
    act(() => fireEvent.click(cards[5]));
    await waitFor(() => expect(tile(M.play.guess)).toMatch(/4(?!\d)/));
  });

  it("previews a game in its groups", async () => {
    renderWithProviders(<NimPreview paused />);
    await screen.findByRole("img", { name: M.view_heaps });
    expect(screen.getAllByTestId("odd").length).toBeGreaterThan(0);
  });
});

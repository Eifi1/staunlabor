/**
 * The page about counting an area against the engine's defaults (`src/test/experiments.ts`): the board and every equation explained; a corner
 * dragged, a corner pulled out of a side and straightened away again; the sliders and what the band refuses; the shapes and what is drawn into
 * them; the check cases' "Set it up"; a shape by lot; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { PegboardPage, PegboardPreview } from "./pegboard-page";
import { figures, SHAPES, type Band, type Bands } from "./simulate/pegboard";

const X = E.pegboard;
const S = X.play.status;
const FISH = SHAPES.fish[0];
const plain = (text: string | null | undefined) => (text ?? "").replaceAll("\u00a0", " ");
const fill = (line: string, values: Record<string, string | number>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, String(value)), line);
/** The line beside the drawing: the kit's tiles have empty status regions of their own, so it is found by its words. */
const says = (line: string, values: Record<string, string | number>) =>
  waitFor(() =>
    expect(screen.getAllByRole("status").map((element) => plain(element.textContent))).toContain(
      plain(fill(line, values)),
    ),
  );
/** The sentence for a band without a hole, from the port. */
const counts = (bands: Bands) => {
  const { inside, on_band, counted } = figures(bands);
  const digits = Number.isInteger(counted) ? 0 : 1;
  const words = { inside, band: on_band, half: (on_band / 2).toFixed(digits), area: counted.toFixed(digits) };
  return says(S.nails, words);
};
const board = () => screen.findByRole("img", { name: X.views.nails });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const setUp = async (index: number) => {
  const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
  expect(buttons).toHaveLength(6);
  act(() => fireEvent.click(buttons[index]));
};
/** The board, as large as its view box: jsdom gives a drawing no size. */
const sizedBoard = async () => {
  const view = await board();
  vi.spyOn(view, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, 364, 364));
  return view;
};
const drag = (view: HTMLElement, what: string, ...nails: (readonly [number, number])[]) => {
  act(() => fireEvent.pointerDown(screen.getByTestId(what), { pointerId: 1 }));
  for (const [x, y] of nails) {
    act(() => fireEvent.pointerMove(view, { pointerId: 1, clientX: 22 + 40 * x, clientY: 342 - 40 * y }));
  }
  act(() => fireEvent.pointerUp(view, { pointerId: 1 }));
};
const withCorner = (band: Band, corner: number, to: readonly [number, number]): Bands => [
  band.map((nail, i) => (i === corner ? to : nail)),
];

beforeEach(() => {
  mockExperiments();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("the area that is counted", () => {
  it("draws the board with its nails, every equation explained, and counts the fish", async () => {
    renderWithProviders(<PegboardPage />);
    expect(await board()).toBeInTheDocument();
    // Three in the model, one in how it is computed, one in the trick, six check cases.
    expect(legends()).toHaveLength(11);
    await says(S.nails, { inside: 23, band: 14, half: 7, area: 29 });
    expect(screen.getAllByTestId("inside")).toHaveLength(23);
    expect(screen.getAllByTestId("on-band")).toHaveLength(14);
  });

  it("moves a corner with the pointer, and leaves it where the band would touch itself", async () => {
    renderWithProviders(<PegboardPage />);
    const view = await sizedBoard();
    drag(view, "corner-1", [1, 7]);
    await counts(withCorner(FISH, 0, [1, 7]));
    // Onto its neighbour: the band stays as it was.
    drag(view, "corner-1", [2, 2]);
    await counts(withCorner(FISH, 0, [1, 7]));
  });

  it("pulls a new corner out of a side, and drops one that is pulled straight", async () => {
    renderWithProviders(<PegboardPage />);
    const view = await sizedBoard();
    // The second side runs from (2, 2) to (5, 2); on its own line there is nothing to pull.
    // At (3, 0) all its neighbours still bend; at (4, 0) corner 2 would lie on a straight line and be dropped.
    drag(view, "side-2", [4, 2], [3, 1], [3, 0]);
    await counts([[...FISH.slice(0, 2), [3, 0], ...FISH.slice(2)]]);
    expect(screen.getByTestId("corner-9")).toBeInTheDocument();
    drag(view, "corner-3", [4, 2]);
    await counts(SHAPES.fish);
    expect(screen.queryByTestId("corner-9")).not.toBeInTheDocument();
  });

  it("moves the chosen corner with the sliders", async () => {
    renderWithProviders(<PegboardPage />);
    await board();
    setSlider(X.play.corner, 4);
    await waitFor(() => expect(sliderText(X.play.column)).toMatch(/^9/));
    setSlider(X.play.column, 8);
    await counts(withCorner(FISH, 3, [7, 0]));
    setSlider(X.play.row, 2);
    await counts(withCorner(FISH, 3, [7, 1]));
  });

  it("draws the round shape with its circle until the band is changed", async () => {
    renderWithProviders(<PegboardPage />);
    const view = await sizedBoard();
    press(X.play.shape.round);
    await says(S.nails, { inside: 37, band: 12, half: 6, area: 42 });
    expect(screen.getByTestId("circle")).toBeInTheDocument();
    drag(view, "corner-1", [8, 5]);
    await waitFor(() => expect(screen.queryByTestId("circle")).not.toBeInTheDocument());
  });

  it("cuts the splinter and the star into triangles and sets the discs' pieces together", async () => {
    renderWithProviders(<PegboardPage />);
    await board();
    press(X.play.shape.splinter);
    pick(X.play.looks.halves);
    await says(S.halves, { triangles: 1, area: "0.5" });
    press(X.play.shape.star);
    await says(S.halves, { triangles: 32, area: 16 });
    pick(X.play.looks.turns);
    await says(S.turns, { inside: 13, band: 8, area: 16 });
  });

  it("sets up the frame from the check cases, and counts its hole", async () => {
    renderWithProviders(<PegboardPage />);
    await board();
    await setUp(3);
    await says(S.hole, { inside: 12, band: 32, half: 16, area: 28 });
    await setUp(5);
    await says(S.turns, { inside: 12, band: 32, area: 28 });
  });

  it("draws a shape by lot", async () => {
    // Always the fifth corner to the middle of the board.
    vi.spyOn(Math, "random").mockReturnValue(0.5);
    renderWithProviders(<PegboardPage />);
    await board();
    press(X.play.again);
    await counts(withCorner(FISH, 4, [4, 4]));
  });

  it("previews the board, no controls", async () => {
    renderWithProviders(<PegboardPreview paused />);
    expect(await board()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

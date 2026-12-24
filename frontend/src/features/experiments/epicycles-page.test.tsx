/**
 * The page of the circles on circles against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; five circles at the start and more of them;
 * another line; a line of the reader's own, and a mere dot that is none; the check cases' "Set it up"; and the preview.
 *
 * Read for a reader who asked for reduced motion, so the pen stands at its start until it is set going.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { EpicyclesPage, EpicyclesPreview } from "./epicycles-page";

const X = E.epicycles;
const P = X.play;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent)
    .join(" ");
const says = (n: string, far: string) => `${fill(P.status.many, { n, far })} ${P.status.scale}`;
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const scene = () => screen.findByRole("img", { name: X.view_scene });

/** Draws on the board, which stands 400 by 300 px at the window's corner here, from point to point. */
function draw(points: [number, number][]) {
  const board = screen.getByRole("img", { name: X.view_board });
  board.getBoundingClientRect = () => ({ left: 0, top: 0, width: 400, height: 300 }) as DOMRect;
  const [first, ...rest] = points.map(([clientX, clientY]) => ({ clientX, clientY, pointerId: 1 }));
  act(() => void fireEvent.pointerDown(board.querySelector("rect")!, first));
  for (const at of rest) act(() => void fireEvent.pointerMove(board, at));
  act(() => void fireEvent.pointerUp(board, { pointerId: 1 }));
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

describe("the circles on circles", () => {
  it("draws the chain, the chart and the corner, every equation explained, with five circles at first", async () => {
    renderWithProviders(<EpicyclesPage />);
    await scene();
    for (const name of [X.view_chart, X.view_trick]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Four in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    expect(status()).toContain(says("5", "4.0"));
    expect(sliderText(P.circles)).toMatch(/^5\b/);
    for (const [n, far] of [
      ["2", "9.9"],
      ["5", "4.0"],
      ["20", "1.0"],
    ]) {
      expect(screen.getByText(fill(X.trick.curve, { n, far }))).toBeInTheDocument();
    }
    expect(screen.getByRole("button", { name: PLAY.run })).toBeInTheDocument();
  });

  it("comes closer the more circles there are, as the check cases set them", async () => {
    renderWithProviders(<EpicyclesPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    expect(status()).toContain(`${fill(P.status.one, { far: "19" })} ${P.status.scale}`);
    act(() => fireEvent.click(buttons[3]));
    expect(status()).toContain(says("21", "0.96"));
    expect(sliderText(P.circles)).toMatch(/^21\b/);
    act(() => fireEvent.click(buttons[5]));
    expect(status()).toContain(says("2", "15"));
    expect(screen.getByRole("radio", { name: P.shape_star })).toBeChecked();
  });

  it("takes the other lines apart: the star needs 26 circles, the eight 15", async () => {
    renderWithProviders(<EpicyclesPage />);
    await scene();
    pick(P.shape_star);
    expect(status()).toContain(says("5", "5.0"));
    expect(screen.getByText("26")).toBeInTheDocument();
    pick(P.shape_eight);
    expect(status()).toContain(says("5", "11"));
    expect(screen.getByText("15")).toBeInTheDocument();
  });

  it("takes a line of the reader's own apart, and waits on after a mere dot", async () => {
    renderWithProviders(<EpicyclesPage />);
    await scene();
    expect(screen.queryByRole("radio", { name: P.shape_own })).not.toBeInTheDocument();
    press(P.draw);
    expect(status()).toContain(P.status.draw);
    draw([
      [200, 150],
      [203, 150],
    ]);
    expect(screen.getByRole("img", { name: X.view_board })).toBeInTheDocument();
    // The square on its side, 105 px from the middle to a corner: the same circles again, turned the other way.
    const half = 105 * Math.SQRT1_2;
    draw([
      [200 - half, 150 - half],
      [200 + half, 150 - half],
      [200 + half, 150 + half],
      [200 - half, 150 + half],
    ]);
    await scene();
    expect(screen.getByRole("radio", { name: P.shape_own })).toBeChecked();
    expect(status()).toContain(says("5", "4.0"));
  });

  it("puts the board away again without a line", async () => {
    renderWithProviders(<EpicyclesPage />);
    await scene();
    press(P.draw);
    press(P.cancel);
    expect(await scene()).toBeInTheDocument();
    expect(status()).toContain(says("5", "4.0"));
  });

  it("previews the square being drawn, no controls", async () => {
    renderWithProviders(<EpicyclesPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

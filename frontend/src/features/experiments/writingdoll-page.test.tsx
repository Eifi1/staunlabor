/**
 * The machine that writes, the page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the doll and
 * its discs, the chart and the trick's drawing, every equation explained; every line of the status with a setting that gives it; the
 * reader's own strokes cut into discs, the sheet wiped and put away; the W by "Set it up"; the preview.
 *
 * It is read for a reader who asked for reduced motion, for whom the word stands written, so no frame has to be waited for.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { WritingdollPage, WritingdollPreview } from "./writingdoll-page";

const X = E.writingdoll;
const P = X.play;
/** Hard spaces as plain ones, on both sides. */
const plain = (text: string) => text.replace(/\u00a0/g, " ");
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const scene = () => screen.findByRole("img", { name: X.view_scene });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
/** Whether the page's own line says so: the kit's tiles have status regions of their own. */
const says = (line: string, values: Record<string, string> = {}) =>
  expect(screen.getAllByRole("status").map((region) => plain(region.textContent))).toContain(plain(fill(line, values)));
/** The track of the pieces is logarithmic: the number is typed. */
const pieces = (n: number) => {
  const field = screen.getByRole("textbox", { name: P.pieces });
  act(() => {
    fireEvent.change(field, { target: { value: String(n) } });
    fireEvent.blur(field);
  });
};

/** One stroke on the sheet, which stands 480 by 320 px at the window's corner here, 8 px a millimetre. */
function draw(points: [number, number][]) {
  const board = screen.getByRole("img", { name: X.view_board });
  board.getBoundingClientRect = () => ({ left: 0, top: 0, width: 480, height: 320 }) as DOMRect;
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

describe("the machine that writes", () => {
  it("draws the doll, the rises and the trick, every equation explained, and writes its word truly", async () => {
    renderWithProviders(<WritingdollPage />);
    await scene();
    expect(screen.getByRole("img", { name: X.view_chart })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_trick })).toBeInTheDocument();
    // Four in the model, two in how it is computed, five check cases.
    expect(legends()).toHaveLength(11);
    says(P.status.true);
  });

  it("rounds the corners with eight pieces on a disc, then drags the pen, then never lifts it", async () => {
    renderWithProviders(<WritingdollPage />);
    await scene();
    pieces(8);
    says(P.status.rounded, { far: "3.5" });
    pieces(10);
    // 0.45 % of the way: told as one per cent, not as none.
    says(P.status.drags, { far: "4.8", share: "1" });
    pieces(40);
    says(P.status.never, { far: "19.0" });
    setSlider(P.base_mm, 60);
    setSlider(P.tip_mm, 0.2);
    says(P.status.rounded, { far: "2.4" });
  });

  it("writes the page's other words", async () => {
    renderWithProviders(<WritingdollPage />);
    await scene();
    pick(P.shape_w);
    expect(screen.getByRole("radio", { name: P.shape_w })).toBeChecked();
    says(P.status.true);
  });

  it("cuts the discs for the reader's own strokes, once they are long enough", async () => {
    renderWithProviders(<WritingdollPage />);
    await scene();
    expect(screen.queryByRole("radio", { name: P.shape_own })).not.toBeInTheDocument();
    press(P.draw);
    says(P.status.draw);
    expect(screen.getByRole("button", { name: P.cut })).toBeDisabled();
    // A dab is a dot, and too little for a disc.
    draw([[100, 100]]);
    expect(screen.getByRole("button", { name: P.cut })).toBeDisabled();
    draw([
      [40, 280],
      [40, 40],
      [200, 280],
    ]);
    press(P.cut);
    await scene();
    expect(screen.getByRole("radio", { name: P.shape_own })).toBeChecked();
  });

  it("wipes the sheet, and puts it away without a word", async () => {
    renderWithProviders(<WritingdollPage />);
    await scene();
    press(P.draw);
    draw([
      [40, 280],
      [200, 40],
    ]);
    expect(screen.getByRole("button", { name: P.cut })).toBeEnabled();
    press(P.wipe);
    expect(screen.getByRole("button", { name: P.cut })).toBeDisabled();
    press(P.cancel);
    expect(await scene()).toBeInTheDocument();
    says(P.status.true);
  });

  it("sets up the eight Ws on large discs", async () => {
    renderWithProviders(<WritingdollPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(5);
    act(() => fireEvent.click(buttons[3]));
    expect(screen.getByRole("radio", { name: P.shape_w })).toBeChecked();
    expect(sliderText(P.base_mm)).toMatch(/^60\b/);
    says(P.status.rounded, { far: "0.5" });
  });

  it("previews the word being written, no controls", async () => {
    renderWithProviders(<WritingdollPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

/**
 * The page with four pieces and a hole against the engine's defaults (`src/test/experiments.ts`): the pieces, every equation explained; the answer
 * held until the hole is seen; the way there and back; another figure; the check cases' "Set it up"; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { MissingsquarePage, MissingsquarePreview } from "./missingsquare-page";

const X = E.missingsquare;
const S = X.play.status;
const plain = (text: string | null | undefined) => (text ?? "").replaceAll("\u00a0", " ");
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The line beside the drawing: the kit's tiles have empty status regions of their own, so it is found by its words. */
const lines = () => screen.getAllByRole("status").map((element) => plain(element.textContent));
const says = (line: string, values: Record<string, string> = {}) =>
  waitFor(() => expect(lines()).toContain(plain(fill(line, values))));
const pieces = () => screen.findByRole("img", { name: X.view_pieces });
const edge = () => screen.queryByRole("img", { name: X.view_edge });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const setUp = async (index: number) => {
  const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
  expect(buttons).toHaveLength(6);
  act(() => fireEvent.click(buttons[index]));
};

/** Frames by hand, each a twentieth of a second. */
let frames: FrameRequestCallback[] = [];
let now = 0;
const passSeconds = (seconds: number) => {
  for (let i = 0; i < seconds * 20; i += 1) {
    act(() => {
      now += 50;
      const due = frames;
      frames = [];
      due.forEach((frame) => frame(now));
    });
  }
};

beforeEach(() => {
  mockExperiments();
  frames = [];
  now = 0;
  vi.stubGlobal("requestAnimationFrame", (frame: FrameRequestCallback) => frames.push(frame));
  vi.stubGlobal("cancelAnimationFrame", () => {
    frames = [];
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("four pieces and a hole", () => {
  it("draws the pieces without a gap, every equation explained, the answer held", async () => {
    renderWithProviders(<MissingsquarePage />);
    expect(await pieces()).toBeInTheDocument();
    // Three in the model, three in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    await says(S.full, { squares: "15" });
    expect(screen.queryByTestId("hole")).not.toBeInTheDocument();
    expect(edge()).not.toBeInTheDocument();
  });

  it("moves the pieces to the hole, lets the answer out, and moves them back", async () => {
    renderWithProviders(<MissingsquarePage />);
    await pieces();
    press(PLAY.start);
    passSeconds(1);
    await says(S.moving);
    passSeconds(3);
    await says(S.gap, { places: "16", squares: "15" });
    expect(screen.getByTestId("hole")).toBeInTheDocument();
    expect(edge()).toBeInTheDocument();
    press(PLAY.run);
    passSeconds(4);
    await says(S.full, { squares: "15" });
    expect(screen.queryByTestId("hole")).not.toBeInTheDocument();
    // Once out, the answer stays.
    expect(edge()).toBeInTheDocument();
  }, 180_000);

  it("gives the answer when asked for it", async () => {
    renderWithProviders(<MissingsquarePage />);
    await pieces();
    press(E.frame.show);
    expect(edge()).toHaveTextContent(fill(X.scene.above, { wide: "13" }));
    expect(screen.getByText(X.play.tiles.strip)).toBeInTheDocument();
  });

  it("takes the pieces by hand, and another figure", async () => {
    renderWithProviders(<MissingsquarePage />);
    await pieces();
    setSlider(X.play.moved, "50");
    await says(S.moving);
    setSlider(X.play.moved, "100");
    act(() => fireEvent.click(screen.getByRole("radio", { name: "34 × 13" })));
    await says(S.gap, { places: "105", squares: "104" });
    expect(edge()).toHaveTextContent(fill(X.scene.below, { wide: "34" }));
  });

  it("sets up a check case, in its figure and its layout", async () => {
    renderWithProviders(<MissingsquarePage />);
    await pieces();
    await setUp(5);
    await says(S.gap, { places: "105", squares: "104" });
    await setUp(0);
    await says(S.full, { squares: "15" });
  });

  it("previews the pieces, no controls", async () => {
    renderWithProviders(<MissingsquarePreview paused />);
    expect(await pieces()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

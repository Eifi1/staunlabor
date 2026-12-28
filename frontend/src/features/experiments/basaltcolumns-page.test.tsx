/**
 * The page about columns nobody carved against the engine's defaults (`src/test/experiments.ts`): its three drawings, every equation explained;
 * the climb to the top; the sliders and starch; another piece's column; new ground; the check cases' "Set it up"; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { BasaltcolumnsPage, BasaltcolumnsPreview } from "./basaltcolumns-page";
import { corners, course, front, pattern, pieceAt, piecesAt, type Material } from "./simulate/basaltcolumns";

const X = E.basaltcolumns;
const S = X.play.status;
const SEED = 89;
/** Without the hard spaces, and without the figure spaces that keep a running number's room. */
const plain = (text: string | null | undefined) =>
  (text ?? "").replaceAll(/[\u2007\u202f]/g, "").replaceAll("\u00a0", " ");
const fill = (line: string, values: Record<string, string | number>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, String(value)), line);
/** The line beside the drawings: the kit's tiles have empty status regions of their own, so it is found by its words. */
const lines = () => screen.getAllByRole("status").map((element) => plain(element.textContent));
const says = (line: string, values: Record<string, string | number>) =>
  waitFor(() => expect(lines()).toContain(plain(fill(line, values))));
/** The sentence for cracks on their way, from the port. */
const climbed = (striae: number, { material = "lava" as Material, width_m = 0.5, seed = SEED } = {}) => {
  const now = pattern(piecesAt(course(seed), striae));
  const { height_m } = front({ material, width_m, striae, seed });
  return says(S[material], {
    height: (height_m * (material === "lava" ? 1 : 1000)).toFixed(2),
    corners: now.mean_corners.toFixed(1),
    six: Math.round(48 * now.six_share),
    pieces: 48,
  });
};
const ground = () => screen.findByRole("img", { name: X.view_ground });
const column = () => screen.getByRole("img", { name: X.view_column });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
/** How many corners the pulled-out column has, by the words beside it. */
const cornersOf = (piece: number, striae: number) =>
  fill(X.corners, { corners: corners(pieceAt(course(SEED), piece, striae)) });

/** Frames by hand, each a twentieth of a second: the page's loop counts no longer step. */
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
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("the columns nobody carved", () => {
  it("draws the ground, a column and the chart, every equation explained, and four corners everywhere", async () => {
    renderWithProviders(<BasaltcolumnsPage />);
    const view = await ground();
    expect(column()).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_chart })).toBeInTheDocument();
    // Three in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    expect(within(view).getAllByText("4")).toHaveLength(48);
    await says(S.ground, { pieces: 48 });
  });

  it("lets the cracks climb to the top, where most pieces have six corners", async () => {
    renderWithProviders(<BasaltcolumnsPage />);
    const view = await ground();
    press(PLAY.restart);
    // A hundred and thirty steps, ten a second.
    passSeconds(15);
    await climbed(130);
    expect(sliderText(X.play.striae)).toMatch(/^130/);
    expect(within(view).getAllByText("6")).toHaveLength(26);
  }, 180_000);

  it("follows the sliders, and starch has narrow columns", async () => {
    renderWithProviders(<BasaltcolumnsPage />);
    await ground();
    setSlider(X.play.striae, 40);
    await climbed(40);
    act(() => fireEvent.click(screen.getByRole("radio", { name: X.play.materials.starch })));
    await climbed(40, { material: "starch", width_m: 0.002 });
    expect(screen.getByText(X.play.caption_starch, { exact: false })).toBeInTheDocument();
  });

  it("pulls out the column of the piece that is tapped, and the next one", async () => {
    renderWithProviders(<BasaltcolumnsPage />);
    await ground();
    setSlider(X.play.striae, 130);
    await climbed(130);
    act(() => fireEvent.click(screen.getByTestId("piece-13")));
    expect(within(column()).getByText(cornersOf(13, 130))).toBeInTheDocument();
    press(X.play.next_column);
    expect(within(column()).getByText(cornersOf(14, 130))).toBeInTheDocument();
  });

  it("breaks new ground", async () => {
    vi.spyOn(Math, "random").mockReturnValue(0.5);
    renderWithProviders(<BasaltcolumnsPage />);
    await ground();
    press(X.play.again);
    await says(S.ground, { pieces: 48 });
    setSlider(X.play.striae, 70);
    await climbed(70, { seed: 2_147_483_648 });
  });

  it("sets up the check cases", async () => {
    renderWithProviders(<BasaltcolumnsPage />);
    await ground();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[4]));
    await climbed(130, { width_m: 1 });
    act(() => fireEvent.click(buttons[5]));
    await climbed(130, { material: "starch", width_m: 2 * Math.sqrt(2.9e-6 / Math.PI) });
  });

  it("previews the ground, no controls", async () => {
    renderWithProviders(<BasaltcolumnsPreview paused />);
    expect(await ground()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

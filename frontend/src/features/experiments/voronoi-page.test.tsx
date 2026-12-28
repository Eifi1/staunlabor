/**
 * The page about sharing land by nearness against the engine's defaults (`src/test/experiments.ts`): the map and the chart, every equation
 * explained; the house on the land, on a border and on a corner; a click and a drag; the centring's run to its end; the coat; the check cases'
 * "Set it up"; a new draw; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { after, course, figures, household, wells, type Point, type Setup } from "./simulate/voronoi";
import { VoronoiPage, VoronoiPreview } from "./voronoi-page";

const X = E.voronoi;
const S = X.play.status;
const START: Setup = { start: "scattered", count: 20, seed: 12, rounds: 0, house_x: 700, house_y: 700 };
/** Without the hard spaces, and without the figure spaces that keep a running number's room. */
const plain = (text: string | null | undefined) =>
  (text ?? "").replaceAll(/[\u2007\u202f]/g, "").replaceAll("\u00a0", " ");
const fill = (line: string, values: Record<string, string | number>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, String(value)), line);
/** The line beside the drawing: the kit's tiles have empty status regions of their own, so it is found by its words. */
const lines = () => screen.getAllByRole("status").map((element) => plain(element.textContent));
const says = (line: string, values: Record<string, string | number>) =>
  waitFor(() => expect(lines()).toContain(plain(fill(line, values))));
/** The sentence for a house that is one well's, from the port. */
const own = (points: readonly Point[], house: Point) => {
  const { well, near_m, second, far_m } = household(points, house);
  const metres = (m: number) => Math.round(m).toLocaleString("en-US");
  return says(S.own, { well: well + 1, near: metres(near_m), second: second + 1, far: metres(far_m) });
};
const map = () => screen.findByRole("img", { name: X.view_land });
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const setUp = async (index: number) => {
  const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
  expect(buttons).toHaveLength(6);
  act(() => fireEvent.click(buttons[index]));
};
/** The map, as large as its view box: jsdom gives a drawing no size. */
const sizedMap = async () => {
  const land = await map();
  vi.spyOn(land, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, 364, 364));
  return land;
};
/** Where a spot of the land is on the drawing, which here is as large as its view box. */
const at = ([x, y]: Point) => ({ clientX: 10 + (344 * x) / 1500, clientY: 354 - (344 * y) / 1500 });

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

describe("the land shared out by nearness", () => {
  it("draws the map and the chart, every equation explained, and says whose the house is", async () => {
    renderWithProviders(<VoronoiPage />);
    expect(await map()).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_chart })).toBeInTheDocument();
    // Two in the model, four in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    await says(S.own, { well: 11, near: 131, second: 19, far: 174 });
  });

  it("moves the house to where the land is clicked, and with its slider", async () => {
    renderWithProviders(<VoronoiPage />);
    const land = await sizedMap();
    act(() => fireEvent.click(land, at([1200, 300])));
    await own(wells(START), [1200, 300]);
    setSlider(X.play.house_x, 100);
    await own(wells(START), [100, 300]);
  });

  it("moves a well with the pointer, and the click that ends the drag leaves the house alone", async () => {
    renderWithProviders(<VoronoiPage />);
    const land = await sizedMap();
    const to: Point = [720, 640];
    act(() => fireEvent.pointerDown(screen.getByTestId("well-11"), { pointerId: 1 }));
    act(() => fireEvent.pointerMove(land, { pointerId: 1, ...at(to) }));
    act(() => fireEvent.pointerUp(land, { pointerId: 1 }));
    act(() => fireEvent.click(land, at(to)));
    await own(
      wells(START).map((point, i) => (i === 10 ? to : point)),
      [700, 700],
    );
  });

  it("centres the wells to the end of the rounds", async () => {
    renderWithProviders(<VoronoiPage />);
    await map();
    act(() => fireEvent.click(screen.getByRole("button", { name: PLAY.restart })));
    // Sixty rounds take some eleven seconds.
    passSeconds(13);
    await own(after(course(wells(START)), 60), [700, 700]);
    expect(sliderText(X.play.rounds)).toMatch(/^60/);
  }, 180_000);

  it("stops for the hand in the round's field, so that a number half typed stays", async () => {
    renderWithProviders(<VoronoiPage />);
    await map();
    act(() => fireEvent.click(screen.getByRole("button", { name: PLAY.restart })));
    passSeconds(1);
    const field = screen.getByRole("textbox", { name: new RegExp(`^${X.play.rounds}`) });
    act(() => fireEvent.focus(field));
    act(() => fireEvent.change(field, { target: { value: "3" } }));
    passSeconds(1);
    expect(field).toHaveValue("3");
  }, 60_000);

  it("draws the same fields as a giraffe's coat and says how even they are", async () => {
    renderWithProviders(<VoronoiPage />);
    await map();
    pick(X.play.looks.coat);
    expect(await screen.findByRole("img", { name: X.view_coat })).toBeInTheDocument();
    const { largest_ha, smallest_ha } = figures(wells(START));
    await says(S.coat, { patches: 20, ratio: (largest_ha / smallest_ha).toFixed(1) });
    expect(screen.queryByRole("slider", { name: X.play.house_x })).not.toBeInTheDocument();
    pick(X.play.starts.grid);
    await says(S.even, { patches: 16 });
    expect(screen.queryByRole("slider", { name: X.play.count })).not.toBeInTheDocument();
  });

  it("sets the house on London's border and on its corner from the check cases", async () => {
    renderWithProviders(<VoronoiPage />);
    await map();
    await setUp(1);
    await waitFor(() => expect(lines().some((line) => line.includes("192 m"))).toBe(true));
    expect(screen.getByText(X.play.london, { exact: false })).toBeInTheDocument();
    await setUp(2);
    await waitFor(() => expect(lines().some((line) => line.includes("at least three wells"))).toBe(true));
  });

  it("scatters other wells", async () => {
    vi.spyOn(Math, "random").mockReturnValue(0.5);
    renderWithProviders(<VoronoiPage />);
    await map();
    act(() => fireEvent.click(screen.getByRole("button", { name: X.play.again })));
    await own(wells({ ...START, seed: 2_147_483_648 }), [700, 700]);
    setSlider(X.play.count, 5);
    await own(wells({ ...START, seed: 2_147_483_648, count: 5 }), [700, 700]);
  });

  it("previews the map, no controls", async () => {
    renderWithProviders(<VoronoiPreview paused />);
    expect(await map()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

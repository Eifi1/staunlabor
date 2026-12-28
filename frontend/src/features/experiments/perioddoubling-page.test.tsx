/**
 * The page about the road to chaos against the engine's defaults (`src/test/experiments.ts`): the tree and the years, every equation explained,
 * the table of the forks; each of the page's sentences at a place of the knob that gives it; a click and a drag on the tree; the sections; the
 * knob that turns by itself to its end; the check cases' "Set it up"; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { beat } from "./simulate/perioddoubling";
import { PerioddoublingPage, PerioddoublingPreview } from "./perioddoubling-page";

const X = E.perioddoubling;
const S = X.play.status;
/** Without the hard spaces, and without the figure spaces that keep a running number's room. */
const plain = (text: string | null | undefined) =>
  (text ?? "").replaceAll(/[\u2007\u202f]/g, "").replaceAll("\u00a0", " ");
/** The kit's tiles have empty status regions of their own, so the page's line is found by its words. */
const lines = () => screen.getAllByRole("status").map((element) => plain(element.textContent));
/** The page's sentence for a place of the knob, with the port's numbers. */
const says = (line: string, growth: number) => {
  const { years, low, high } = beat({ growth });
  const words = line
    .replaceAll("{{beat}}", String(years || 64))
    .replaceAll("{{low}}", (100 * low).toFixed(1))
    .replaceAll("{{high}}", (100 * high).toFixed(1));
  return waitFor(() => expect(lines()).toContain(plain(words)));
};
const tree = () => screen.findByRole("img", { name: X.view_tree });
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const setUp = async (index: number) => {
  const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
  expect(buttons).toHaveLength(6);
  act(() => fireEvent.click(buttons[index]));
};
/** The tree, as large as its view box: jsdom gives a drawing no size. */
const sizedTree = async () => {
  const drawn = await tree();
  vi.spyOn(drawn, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, 364, 304));
  return drawn;
};
/** A spot so many columns from the tree's left edge, on the drawing as large as its view box, and the growth factor there. */
const at = (column: number) => ({ clientX: 42 + column, clientY: 100 });
const growthAt = (column: number) => Math.round(10_000 * (2.4 + (1.6 * column) / 308)) / 10_000;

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

describe("the road to chaos", () => {
  it("draws the tree and the years, every equation explained, and lists the forks", async () => {
    renderWithProviders(<PerioddoublingPage />);
    expect(await tree()).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_years })).toBeInTheDocument();
    // Four in the model, two in how it is computed, one in the trick, six check cases.
    expect(legends()).toHaveLength(13);
    await says(S.one, 2.8);
    const table = screen.getByRole("table", { name: X.sweet.table.caption });
    expect(within(table).getByText("3.44949")).toBeInTheDocument();
    expect(within(table).getByText("4.751")).toBeInTheDocument();
    expect(within(table).getAllByRole("row")).toHaveLength(7);
  });

  it("says what the years settle on, at every kind of place", async () => {
    renderWithProviders(<PerioddoublingPage />);
    await tree();
    for (const [line, growth] of [
      [S.two, 3.2],
      [S.many, 3.5],
      [S.none, 3.9],
      [S.long, 3.602],
      [S.one, 2.4],
    ] as const) {
      setSlider(X.play.growth, growth);
      await says(line, growth);
    }
  });

  it("shades one beat, and none where there is no beat", async () => {
    renderWithProviders(<PerioddoublingPage />);
    await tree();
    expect(screen.getByTestId("one-beat")).toBeInTheDocument();
    setSlider(X.play.growth, 4);
    await waitFor(() => expect(screen.queryByTestId("one-beat")).not.toBeInTheDocument());
  });

  it("turns the knob with a click and with a drag, whose last click counts for nothing", async () => {
    renderWithProviders(<PerioddoublingPage />);
    const drawn = await sizedTree();
    act(() => fireEvent.click(drawn, at(154)));
    await says(S.two, growthAt(154));
    act(() => fireEvent.pointerDown(screen.getByTestId("knob"), { pointerId: 1 }));
    act(() => fireEvent.pointerMove(drawn, { pointerId: 1, ...at(212) }));
    act(() => fireEvent.pointerUp(drawn, { pointerId: 1 }));
    act(() => fireEvent.click(drawn, at(40)));
    await says(S.many, growthAt(212));
  });

  it("brings the knob into the section shown", async () => {
    renderWithProviders(<PerioddoublingPage />);
    await tree();
    pick(X.play.parts.window);
    expect(sliderText(X.play.growth)).toMatch(/^3\.82/);
    expect(screen.getByText(X.play.caption_window, { exact: false })).toBeInTheDocument();
    pick(X.play.parts.forks);
    expect(sliderText(X.play.growth)).toMatch(/^3\.58/);
    pick(X.play.parts.branch);
    expect(sliderText(X.play.growth)).toMatch(/^3\.828/);
  });

  it("turns by itself from the section's start to its end and stops there", async () => {
    renderWithProviders(<PerioddoublingPage />);
    await tree();
    act(() => fireEvent.click(screen.getByRole("button", { name: PLAY.restart })));
    passSeconds(3);
    expect(sliderText(X.play.growth)).toMatch(/^2\.5/);
    // Eighty clicks, three a second.
    passSeconds(32);
    await says(S.none, 4);
    expect(sliderText(X.play.growth)).toMatch(/^4/);
  }, 180_000);

  it("sets the window's beat of three from its check case, on the whole tree", async () => {
    renderWithProviders(<PerioddoublingPage />);
    await tree();
    pick(X.play.parts.forks);
    await setUp(4);
    await says(S.many, 3.8285);
    expect(screen.getByRole("radio", { name: X.play.parts.whole })).toBeChecked();
  });

  it("previews the tree, no controls", async () => {
    renderWithProviders(<PerioddoublingPreview paused />);
    expect(await tree()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

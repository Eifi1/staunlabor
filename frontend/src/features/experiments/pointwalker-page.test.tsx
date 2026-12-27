/**
 * The page of eleven dots, one person against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`):
 * the drawings, every equation explained; the still dots, of which any two could belong together; the walking ones; which dots
 * are lit; upside down and scattered; the lines; the check cases' "Set it up"; the preview.
 *
 * Read for a reader who asked for reduced motion: a check case's walker then waits for the reader's press, so what is read
 * does not depend on a frame. The dots' ways are held to the engine by `simulate.test.ts`.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { PointwalkerPage, PointwalkerPreview } from "./pointwalker-page";

const X = E.pointwalker;
const P = X.play;
/** Found as the library reads a text: its hard spaces as plain ones. */
const plain = (text: string) => text.replace(/\u00a0/g, " ");
const fill = (line: string, values: Record<string, string>) =>
  plain(Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line));
/** Still, and not scattered: some of the dots cover each other. */
const still = (pairs: string) => `${fill(P.status.still, { all: pairs, pairs })} ${P.status.covered}`;
const moving = (kept: string, pairs: string, turn?: string) =>
  [fill(P.status.moving, { kept, pairs }), ...(turn ? [turn] : [])].join(" ");
const walker = () => screen.findByRole("img", { name: X.view_walker });
const go = () => act(() => fireEvent.click(screen.getByRole("button", { name: PLAY.start })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const flip = (name: string) => act(() => fireEvent.click(screen.getByRole("switch", { name })));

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

describe("eleven dots, one person", () => {
  it("begins with eleven still dots and no line, every equation explained", async () => {
    renderWithProviders(<PointwalkerPage />);
    const view = await walker();
    expect(view.querySelectorAll("circle")).toHaveLength(11);
    expect(view.querySelectorAll("line")).toHaveLength(0);
    expect(screen.getByText(still("55"))).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_left })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_loops })).toBeInTheDocument();
    // Three in the model, three in how it is computed, one in the trick, six check cases.
    expect(legends()).toHaveLength(13);
  });

  it("says, once they walk, which pairs keep their distance and which way the ankles go round", async () => {
    renderWithProviders(<PointwalkerPage />);
    await walker();
    go();
    expect(await screen.findByText(moving("11", "55", P.status.clockwise))).toBeInTheDocument();
    flip(P.upside_down);
    expect(await screen.findByText(moving("11", "55", P.status.counter))).toBeInTheDocument();
    flip(P.scattered);
    expect(await screen.findByText(moving("3", "55", P.status.counter))).toBeInTheDocument();
  });

  it("lights only the dots asked for, and says nothing of ankles that are dark", async () => {
    renderWithProviders(<PointwalkerPage />);
    const view = await walker();
    go();
    pick(P.choices.inner);
    expect(await screen.findByText(moving("7", "21"))).toBeInTheDocument();
    expect(view.querySelectorAll("circle")).toHaveLength(7);
    pick(P.choices.ends);
    expect(await screen.findByText(moving("0", "6", P.status.clockwise))).toBeInTheDocument();
    expect(view.querySelectorAll("circle")).toHaveLength(4);
    expect(screen.getByRole("switch", { name: P.lines })).toBeDisabled();
  });

  it("joins the dots that belong together", async () => {
    renderWithProviders(<PointwalkerPage />);
    const view = await walker();
    flip(P.lines);
    expect(view.querySelectorAll("line")).toHaveLength(10);
    pick(P.choices.inner);
    expect(view.querySelectorAll("line")).toHaveLength(6);
  });

  it("scatters anew only where the dots are scattered", async () => {
    renderWithProviders(<PointwalkerPage />);
    const view = await walker();
    const again = screen.getByRole("button", { name: P.again });
    expect(again).toBeDisabled();
    flip(P.scattered);
    const before = view.innerHTML;
    act(() => fireEvent.click(again));
    expect(view.innerHTML).not.toBe(before);
  });

  it("sets up the inverted figure of the last example, over the reader's pace", async () => {
    renderWithProviders(<PointwalkerPage />);
    await walker();
    setSlider(P.cycle, "2");
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[5]));
    await waitFor(() => expect(screen.getByRole("switch", { name: P.upside_down })).toBeChecked());
    expect(sliderText(P.cycle)).toMatch(/^1\.0\b/);
    expect(screen.getByText(still("55"))).toBeInTheDocument();
  });

  it("previews the walker with his lines, no controls", async () => {
    renderWithProviders(<PointwalkerPreview paused />);
    const view = await walker();
    expect(view.querySelectorAll("circle")).toHaveLength(11);
    expect(view.querySelectorAll("line")).toHaveLength(10);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("switch")).not.toBeInTheDocument();
  });
});

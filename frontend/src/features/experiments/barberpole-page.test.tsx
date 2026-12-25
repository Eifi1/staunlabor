/**
 * The page of the stripes behind a window against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; the sheet's three ways, of which the stripes alone
 * show nothing; the window tipped over and round; the ends marked; the check cases' "Set it up"; the preview.
 *
 * Read for a reader who asked for reduced motion, for whom the sheet waits, so no frame has to be waited for.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { E, legends, mockExperiments, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { BarberpolePage, BarberpolePreview } from "./barberpole-page";

const X = E.barberpole;
const P = X.play;
type Way = "side" | "up" | "across";
type Pattern = "stripes" | "dots" | "crossed";
const says = (way: Way, speed: string, pattern: Pattern, deg: string) =>
  [P.status[way].replace("{{speed}}", speed), P.status[pattern], P.status.ends.replace("{{deg}}", deg)].join(" ");
const scene = () => screen.findByRole("img", { name: X.view_window });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const choose = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));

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

describe("which way the stripes go", () => {
  it("draws the window, the velocities and the three windows, every equation explained", async () => {
    renderWithProviders(<BarberpolePage />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_plane })).toBeInTheDocument();
    const three = within(screen.getByRole("img", { name: X.view_three }));
    for (const deg of ["18°", "45°", "72°"]) expect(three.getByText(deg)).toBeInTheDocument();
    // Four in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    expect(screen.getByText(says("side", "2.8", "stripes", "72"))).toBeInTheDocument();
  });

  it("moves the sheet another way without a change in the ends, and lets dots tell", async () => {
    renderWithProviders(<BarberpolePage />);
    await scene();
    choose(P.ways.across);
    expect(await screen.findByText(says("across", "2.0", "stripes", "72"))).toBeInTheDocument();
    choose(P.patterns.dots);
    expect(await screen.findByText(says("across", "2.0", "dots", "72"))).toBeInTheDocument();
  });

  it("sends the ends sideways once the window is tipped over, and across the stripes in a round one", async () => {
    renderWithProviders(<BarberpolePage />);
    await scene();
    press(P.turn);
    expect(await screen.findByText(says("side", "2.8", "stripes", "18"))).toBeInTheDocument();
    expect(sliderText(P.width)).toMatch(/^18\.0\b/);
    choose(P.windows.round);
    expect(await screen.findByText(says("side", "2.8", "stripes", "45"))).toBeInTheDocument();
    expect(screen.queryByRole("slider", { name: P.height })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: P.turn })).toBeDisabled();
  });

  it("marks the stripes' ends when asked", async () => {
    renderWithProviders(<BarberpolePage />);
    const view = await scene();
    expect(view.querySelectorAll("circle")).toHaveLength(0);
    act(() => fireEvent.click(screen.getByRole("switch", { name: new RegExp(P.marked) })));
    // Seven stripes, of which the outermost two miss the corners.
    await waitFor(() => expect(view.querySelectorAll("circle")).toHaveLength(10));
  });

  it("sets up the crossed stripes", async () => {
    renderWithProviders(<BarberpolePage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    expect(await screen.findByText(says("across", "2.0", "crossed", "72"))).toBeInTheDocument();
    await waitFor(() => expect(sliderText(P.slope)).toMatch(/^30\b/));
  });

  it("previews the pole, no controls", async () => {
    renderWithProviders(<BarberpolePreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

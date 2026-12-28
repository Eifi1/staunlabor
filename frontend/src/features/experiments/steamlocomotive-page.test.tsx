/**
 * The steam locomotive's page against the engine's defaults (`src/test/experiments.ts`): the cylinder over its diagram, the chart, every
 * equation explained; every line of the status with a setting that gives it; the buttons, a check case by "Set it up", the crank turned
 * by hand; and the preview.
 *
 * Read for a reader who asked for reduced motion, for whom the engine stands still, so no frame has to be waited for.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { SteamlocomotivePage, SteamlocomotivePreview } from "./steamlocomotive-page";

const X = E.steamlocomotive;
const P = X.play;
const S = P.status;
/** Hard spaces as plain ones, on both sides. */
const plain = (text: string | null) => (text ?? "").replaceAll("\u00a0", " ");
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const cylinder = () => screen.findByRole("img", { name: X.view_cylinder });
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
/** Whether the page's own line says so: the kit's tiles have status regions of their own. */
const says = (line: string, values: Record<string, string>) =>
  expect(screen.getAllByRole("status").map((region) => plain(region.textContent))).toContain(plain(fill(line, values)));
const pistonAt = () => Number(screen.getByTestId("piston").getAttribute("x"));

function motion(reduced: boolean) {
  // jsdom has no matchMedia; here it answers as the browser of a reader who did or did not ask for reduced motion.
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: reduced && query === "(prefers-reduced-motion: reduce)",
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  }));
}

beforeEach(() => {
  mockExperiments();
  motion(true);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("the steam that works on after it is shut off", () => {
  it("draws the cylinder, its diagram and the chart, every equation explained", async () => {
    renderWithProviders(<SteamlocomotivePage />);
    await cylinder();
    expect(screen.getByRole("img", { name: X.view_chart })).toBeInTheDocument();
    expect(screen.getAllByTestId("test")).toHaveLength(7);
    // Three in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    says(S.early, { cutoff: "30", share: "56", steam: "11.6", full: "21.8" });
    // A quarter of the 200 units of its stroke at 60 degrees: steam still flows in on the left, and out on the right.
    expect(pistonAt()).toBeCloseTo(76 + 50, 6);
    expect(screen.queryByTestId("gate-left-in")).not.toBeInTheDocument();
    expect(screen.getByTestId("gate-left-out")).toBeInTheDocument();
    expect(screen.getByTestId("gate-right-in")).toBeInTheDocument();
    expect(screen.queryByTestId("gate-right-out")).not.toBeInTheDocument();
  });

  it("shuts the valve where the buttons say, or never", async () => {
    renderWithProviders(<SteamlocomotivePage />);
    await cylinder();
    pick(P.cuts.whole);
    says(S.whole, { end: "14.8", steam: "21.8" });
    pick(P.cuts.start);
    says(S.early, { cutoff: "85", share: "14", steam: "19.0", full: "21.8" });
    pick(P.cuts.early);
    says(S.early, { cutoff: "10", share: "75", steam: "9.9", full: "21.8" });
    expect(screen.getByTestId("gate-left-in")).toBeInTheDocument();
  });

  it("says when the steam expands so far that it brakes", async () => {
    renderWithProviders(<SteamlocomotivePage />);
    await cylinder();
    setSlider(P.cutoff, 10);
    setSlider(P.pressure, 7);
    setSlider(P.clearance, 0);
    says(S.over, { cutoff: "10", end: "0.70", back: "1.20", steam: "11.9", full: "22.8" });
  });

  it("sets up the engine of a check case", async () => {
    renderWithProviders(<SteamlocomotivePage />);
    await cylinder();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[4]));
    says(S.whole, { end: "15.5", steam: "18.1" });
  });

  it("turns by hand, and lets the steam out on the way back", async () => {
    renderWithProviders(<SteamlocomotivePage />);
    await cylinder();
    setSlider(P.crank, 180);
    expect(pistonAt()).toBeCloseTo(276, 6);
    expect(screen.queryByTestId("gate-left-out")).not.toBeInTheDocument();
    expect(screen.getByText(X.scene.out)).toBeInTheDocument();
  });

  it("runs by itself when it may move, and offers a pause", async () => {
    motion(false);
    renderWithProviders(<SteamlocomotivePage />);
    await cylinder();
    expect(screen.getByRole("button", { name: PLAY.pause })).toBeInTheDocument();
  });

  it("previews the cylinder, no controls", async () => {
    renderWithProviders(<SteamlocomotivePreview paused />);
    expect(await cylinder()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

/**
 * The cogwheel page against the engine's defaults (`src/test/experiments.ts`): the light, the chart, every equation explained; every line
 * of the status with a setting that gives it; the star's brightness; a check case by "Set it up"; the start; and the preview.
 *
 * The slow motion is not waited for: the reader asked for reduced motion but where the start is meant.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { LightcogwheelPage, LightcogwheelPreview } from "./lightcogwheel-page";

const X = E.lightcogwheel;
const P = X.play;
const S = P.status;
/** Hard spaces as plain ones, on both sides. */
const plain = (text: string | null) => (text ?? "").replaceAll("\u00a0", " ");
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const light = () => screen.findByRole("img", { name: X.view_light });
/** Whether the page's own line says so: the kit's tiles have status regions of their own. */
const says = (line: string, values: Record<string, string>) =>
  expect(screen.getAllByRole("status").map((region) => plain(region.textContent))).toContain(plain(fill(line, values)));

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

describe("a cogwheel times the light", () => {
  it("draws the light under way and the chart, every equation explained", async () => {
    renderWithProviders(<LightcogwheelPage />);
    await light();
    expect(screen.getByRole("img", { name: X.view_chart })).toBeInTheDocument();
    // Three in the model, two in how it is computed, two in the trick, six check cases.
    expect(legends()).toHaveLength(13);
    says(S.darker, { widths: "0.50" });
    expect(Number(screen.getByTestId("star").getAttribute("opacity"))).toBeCloseTo(0.5022, 3);
    // 3.3 gaps gone by, a quarter of one while the light is under way: a gap in the beam, light on both ways and in the eye.
    expect(screen.getAllByTestId("out")).toHaveLength(1);
    expect(screen.getAllByTestId("back")).toHaveLength(1);
    expect(screen.getByTestId("seen")).toBeInTheDocument();
  });

  it("goes dark, bright again and dark once more as the wheel speeds up", async () => {
    renderWithProviders(<LightcogwheelPage />);
    await light();
    setSlider(P.turns, 12);
    says(S.under, { order: "1", speed: "298,356", error: "0.4" });
    setSlider(P.turns, 12.6);
    says(S.over, { order: "1", speed: "313,274", error: "4.5" });
    setSlider(P.turns, 20);
    says(S.brighter, { widths: "1.66" });
    setSlider(P.turns, 30);
    says(S.darker, { widths: "2.49" });
    setSlider(P.turns, 36.2);
    says(S.over, { order: "2", speed: "300,014", error: "0.1" });
  });

  it("says when the way is too short for darkness", async () => {
    renderWithProviders(<LightcogwheelPage />);
    await light();
    setSlider(P.distance, 1);
    says(S.never, { first: "104.1", most: "90" });
  });

  it("sets up the wheel of Marseille, dark to less than a tenth of a per cent", async () => {
    renderWithProviders(<LightcogwheelPage />);
    await light();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    says(S.exact, { order: "1", speed: "299,715" });
    expect(Number(screen.getByTestId("star").getAttribute("opacity"))).toBeLessThan(0.001);
  });

  it("waits for a reader who asked for reduced motion, and runs for others", async () => {
    const { unmount } = renderWithProviders(<LightcogwheelPage />);
    await light();
    expect(screen.getByRole("button", { name: PLAY.start })).toBeInTheDocument();
    unmount();
    motion(false);
    renderWithProviders(<LightcogwheelPage />);
    await light();
    expect(screen.getByRole("button", { name: PLAY.pause })).toBeInTheDocument();
  });

  it("previews the light alone, no controls", async () => {
    renderWithProviders(<LightcogwheelPreview paused />);
    expect(await light()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

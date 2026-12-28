/**
 * Four gyros turn a space station, the page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the
 * station, the charts, every equation explained; the lines of the status that a turn ends in, each with a setting that gives it; a check
 * case by "Set it up"; a run begun and paused; the preview.
 *
 * The turns are read for a reader who asked for reduced motion, for whom they go straight to their end, so no frame has to be waited for.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { SpacegyrosPage, SpacegyrosPreview } from "./spacegyros-page";

const X = E.spacegyros;
const P = X.play;
/** Hard spaces as plain ones, on both sides. */
const plain = (text: string) => text.replace(/\u00a0/g, " ");
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const scene = () => screen.findByRole("img", { name: X.view_scene });
/** The turn from its start; without motion, at once at its end. */
const turnIt = () =>
  act(() => fireEvent.click(screen.getByRole("button", { name: DEFAULT_PLAY_CONTROLS_LABELS.restart })));
/** Whether the page's own line says so: the kit's tiles have status regions of their own. */
const says = (line: string, values: Record<string, string> = {}) =>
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

describe("four gyros turn a space station", () => {
  it("draws the station, its gyros and the charts, every equation explained, and waits", async () => {
    renderWithProviders(<SpacegyrosPage />);
    await scene();
    expect(screen.getByRole("img", { name: X.view_held })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_parts })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_need })).toHaveTextContent("73–86");
    // Three in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    says(P.status.ready);
  });

  it("turns upside down in 80 minutes, but neither in 60 nor in 120", async () => {
    renderWithProviders(<SpacegyrosPage />);
    await scene();
    turnIt();
    says(P.status.done, { min: "80", angle: "180" });
    setSlider(P.minutes, 60);
    says(P.status.ready);
    turnIt();
    says(P.status.full_turning, { min: "12", angle: "8" });
    setSlider(P.minutes, 120);
    turnIt();
    says(P.status.full_pull, { min: "41", angle: "38" });
  });

  it("turns with three gyros in 82 minutes", async () => {
    renderWithProviders(<SpacegyrosPage />);
    await scene();
    act(() => fireEvent.click(screen.getByRole("radio", { name: "3" })));
    turnIt();
    says(P.status.full_turning, { min: "18", angle: "13" });
    setSlider(P.minutes, 82);
    turnIt();
    says(P.status.done, { min: "82", angle: "180" });
  });

  it("cannot hold a small turn, nor a long one that gravity pulls back", async () => {
    renderWithProviders(<SpacegyrosPage />);
    await scene();
    setSlider(P.angle_deg, 10);
    setSlider(P.minutes, 30);
    turnIt();
    says(P.status.full_holding, { min: "31", angle: "10" });
    setSlider(P.angle_deg, 150);
    setSlider(P.minutes, 72);
    turnIt();
    says(P.status.full_back, { min: "68", angle: "150" });
  });

  it("asks more of the gyros without gravity, and sets up the check's slow turn", async () => {
    renderWithProviders(<SpacegyrosPage />);
    await scene();
    act(() => fireEvent.click(screen.getByRole("switch", { name: P.pull })));
    turnIt();
    says(P.status.full_turning, { min: "17", angle: "10" });
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[4]));
    expect(sliderText(P.minutes)).toMatch(/^209\b/);
    turnIt();
    says(P.status.done, { min: "209", angle: "180" });
  });

  it("begins flat when it moves", async () => {
    motion(false);
    renderWithProviders(<SpacegyrosPage />);
    await scene();
    turnIt();
    says(P.status.turning, { min: "0", angle: "0", tilt: "0", share: "0" });
  });

  it("previews the turn, no controls", async () => {
    renderWithProviders(<SpacegyrosPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

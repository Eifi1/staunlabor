/**
 * The pulled reel's page against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; the reel waiting for the first
 * pull; flat it comes, at the limit angle it stays, steeply it goes; a hard pull that makes it slip; the
 * check cases' "Set it up"; the preview.
 *
 * Read for a reader who asked for reduced motion, for whom a pull stands at its end at once, so no
 * frame has to be waited for.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { YoyoPage, YoyoPreview } from "./yoyo-page";

const X = E.yoyo;
const P = X.play;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const scene = () => screen.findByRole("img", { name: X.view_reel });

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

describe("the reel that follows its thread", () => {
  it("draws the reel, the chart and the trick, every equation explained, and waits for the first pull", async () => {
    renderWithProviders(<YoyoPage />);
    await scene();
    expect(screen.getByRole("img", { name: X.view_chart })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_line })).toBeInTheDocument();
    // Four in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    expect(screen.getByText(P.status.guess)).toBeInTheDocument();
    expect(screen.queryByText(P.way_toward)).not.toBeInTheDocument();
    expect(sliderText(P.angle)).toMatch(/^20\.0/);
  });

  it("gives the answer away neither in the chart nor in the tiles before the pull", async () => {
    renderWithProviders(<YoyoPage />);
    await scene();
    const dots = () => screen.getByRole("img", { name: X.view_chart }).querySelectorAll("circle");
    setSlider(P.angle, "60");
    expect(dots()).toHaveLength(0);
    expect(screen.queryByText(P.none_still)).not.toBeInTheDocument();
    press(P.pulls.turning);
    // The speed's tile and the thread's.
    expect(await screen.findAllByText(P.none_still)).toHaveLength(2);
    expect(dots()).toHaveLength(1);
  });

  it("comes at a flat pull, stays at the limit angle and goes at a steep one", async () => {
    renderWithProviders(<YoyoPage />);
    await scene();
    press(P.pulls.flat);
    expect(await screen.findByText(fill(P.status.toward, { angle: "20.0", s: "1.7" }))).toBeInTheDocument();
    expect(screen.getByText(P.way_toward)).toBeInTheDocument();
    press(P.pulls.turning);
    expect(await screen.findByText(fill(P.status.still, { angle: "60.0" }))).toBeInTheDocument();
    press(P.pulls.steep);
    expect(await screen.findByText(fill(P.status.away, { angle: "80.0", s: "1.9" }))).toBeInTheDocument();
    expect(screen.getByText(P.way_away)).toBeInTheDocument();
  });

  it("waits again when a slider moves, and slips when pulled hard", async () => {
    renderWithProviders(<YoyoPage />);
    await scene();
    press(P.pulls.flat);
    setSlider(P.pull, "6");
    expect(await screen.findByText(P.status.guess)).toBeInTheDocument();
    press(P.pulls.flat);
    const comes = fill(P.status.toward, { angle: "20.0", s: "0.6" });
    expect(await screen.findByText(`${comes} ${fill(P.status.slips, { pull: "5.0" })}`)).toBeInTheDocument();
    expect(screen.getByText(P.none_slips)).toBeInTheDocument();
  });

  it("sets a check case up: the yo-yo with a thin hub, which stays at 78.5°", async () => {
    renderWithProviders(<YoyoPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[2]));
    expect(await screen.findByText(fill(P.status.still, { angle: "78.5" }))).toBeInTheDocument();
    expect(sliderText(P.hub)).toMatch(/^2\.0/);
  });

  it("previews the reel on its way, no controls", async () => {
    renderWithProviders(<YoyoPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

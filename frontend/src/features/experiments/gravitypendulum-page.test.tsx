/**
 * The pendulum clock's page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the
 * drawings, every equation explained; the clock on the Zugspitze, beside it in a balloon, in Cayenne, at the pole, and
 * set right where it stands; the hands after thirty days; the check cases' "Set it up"; the film's buttons; the preview.
 *
 * Read for a reader who asked for reduced motion, so the film waits and its day is typed.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { GravitypendulumPage, GravitypendulumPreview } from "./gravitypendulum-page";

const P = E.gravitypendulum;
const S = P.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The line beside the drawing, among whatever else the page announces. */
const statuses = () => screen.getAllByRole("status").map((element) => element.textContent);
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const scene = () => screen.findByRole("img", { name: P.view_scene });

beforeEach(() => {
  mockExperiments();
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

describe("the clock that runs slow in the mountains", () => {
  it("draws the clocks, the parts of the rate and the measured mountains, every equation explained", async () => {
    renderWithProviders(<GravitypendulumPage />);
    await scene();
    for (const name of [P.view_parts, P.view_chart]) expect(screen.getByLabelText(name)).toBeInTheDocument();
    // Three in the model, three in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    expect(statuses()).toContain(fill(S.slow, { s: "23.0", time: "11 min 30 s" }));
    expect(document.body.textContent).not.toMatch(/experiments\.[a-z]/);
  });

  it("loses more in a balloon, more still in Cayenne, and gains at the pole", async () => {
    renderWithProviders(<GravitypendulumPage />);
    await scene();
    press(P.play.balloon);
    expect(statuses()).toContain(fill(S.slow, { s: "30.3", time: "15 min 8 s" }));
    press(P.play.cayenne);
    expect(statuses()).toContain(fill(S.slow, { s: "128.2", time: "64 min 6 s" }));
    press(P.play.pole);
    expect(statuses()).toContain(fill(S.fast, { s: "228.8", time: "114 min 23 s" }));
    press(P.play.zugspitze);
    expect(statuses()).toContain(fill(S.slow, { s: "23.0", time: "11 min 30 s" }));
  });

  it("runs true where it is set right", async () => {
    renderWithProviders(<GravitypendulumPage />);
    await scene();
    press(P.play.set_here);
    expect(statuses()).toContain(S.right);
    expect(sliderText(P.play.home_m)).toMatch(/2.?941/);
  });

  it("shows the hands as far behind as the days have made them", async () => {
    renderWithProviders(<GravitypendulumPage />);
    await scene();
    setSlider(P.play.days, "30");
    expect(screen.getByText(fill(P.scene.slow, { time: "11 min 30 s" }))).toBeInTheDocument();
    expect(screen.getByText(fill(P.scene.days, { n: "30" }))).toBeInTheDocument();
  });

  it("sets the check cases up", async () => {
    renderWithProviders(<GravitypendulumPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    expect(statuses()).toContain(fill(S.slow, { s: "128.2", time: "64 min 6 s" }));
  });

  it("starts and stops the film", async () => {
    renderWithProviders(<GravitypendulumPage />);
    await scene();
    press(PLAY.start);
    expect(screen.getByRole("button", { name: PLAY.pause })).toBeInTheDocument();
    press(PLAY.pause);
    expect(screen.queryByRole("button", { name: PLAY.pause })).not.toBeInTheDocument();
  });

  it("previews the clocks, no controls", async () => {
    renderWithProviders(<GravitypendulumPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

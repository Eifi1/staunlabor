/**
 * Jumping onto the roundabout, the page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the
 * scene, the bars and the trick's chart, every equation explained; the status after a jump on each way and with settings that speed the
 * roundabout up, leave it, stop it, turn it round and set it going; the walk to the middle and back; a check's "Set it up"; the preview.
 *
 * Read for a reader who asked for reduced motion, for whom the child is on at once and at once in the middle: no frame is waited for.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { RoundaboutPage, RoundaboutPreview } from "./roundabout-page";

const X = E.roundabout;
const P = X.play;
/** Hard spaces as plain ones, on both sides. */
const plain = (text: string) => text.replace(/\u00a0/g, " ");
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const scene = () => screen.findByRole("img", { name: X.view_scene });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
/** Whether the page's own line says so: the kit's tiles have status regions of their own. */
const says = (...lines: [string, Record<string, string>?][]) =>
  expect(screen.getAllByRole("status").map((region) => plain(region.textContent))).toContain(
    plain(lines.map(([line, values]) => fill(line, values ?? {})).join(" ")),
  );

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

describe("jumping onto the roundabout", () => {
  it("draws the roundabout, the bars and the chart, every equation explained, nobody on it yet", async () => {
    renderWithProviders(<RoundaboutPage />);
    await scene();
    expect(screen.getByRole("img", { name: X.view_bars })).toHaveTextContent(X.bars.waiting);
    expect(screen.getByRole("img", { name: X.view_chart })).toBeInTheDocument();
    // Three in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(10);
    says([P.status.before, { turns: "0.30", rim: "3.4" }]);
    expect(screen.getByRole("button", { name: P.inwards })).toBeDisabled();
    expect(screen.getByRole("slider", { name: P.place })).toBeDisabled();
  });

  it("slows on each of the three ways at 2 m/s, most against the turn", async () => {
    renderWithProviders(<RoundaboutPage />);
    await scene();
    press(P.jump);
    says([P.status.slowed, { from: "0.30", to: "0.27" }]);
    pick(P.ways.in);
    // Another way is a new try.
    says([P.status.before, { turns: "0.30", rim: "3.4" }]);
    press(P.jump);
    says([P.status.slowed, { from: "0.30", to: "0.22" }]);
    pick(P.ways.against);
    press(P.jump);
    says([P.status.slowed, { from: "0.30", to: "0.17" }]);
  });

  it("goes faster with a child faster than the rim, and on as before with one as fast", async () => {
    renderWithProviders(<RoundaboutPage />);
    await scene();
    setSlider(P.run_m_s, 5);
    press(P.jump);
    says([P.status.sped, { from: "0.30", to: "0.34" }]);
    setSlider(P.run_m_s, 3.4);
    press(P.jump);
    says([P.status.same, { to: "0.30" }]);
  });

  it("is turned round, stopped, set going or left at rest", async () => {
    renderWithProviders(<RoundaboutPage />);
    await scene();
    pick(P.ways.against);
    setSlider(P.turns_s, 0.1);
    setSlider(P.run_m_s, 5);
    press(P.jump);
    says([P.status.reversed, { from: "0.10", to: "0.05" }]);
    setSlider(P.run_m_s, 3.1);
    press(P.jump);
    says([P.status.stopped, { from: "0.10" }]);
    setSlider(P.turns_s, 0);
    says([P.status.still]);
    press(P.jump);
    says([P.status.started, { to: "0.07" }]);
    pick(P.ways.in);
    press(P.jump);
    says([P.status.rest]);
  });

  it("turns as before once the child who came straight in is in the middle, and slower again at the rim", async () => {
    renderWithProviders(<RoundaboutPage />);
    await scene();
    pick(P.ways.in);
    press(P.jump);
    press(P.inwards);
    says([P.status.slowed, { from: "0.30", to: "0.22" }], [P.status.inside, { now: "0.30" }]);
    expect(sliderText(P.place)).toMatch(/^0\b/);
    press(P.outwards);
    says([P.status.slowed, { from: "0.30", to: "0.22" }]);
    setSlider(P.place, 50);
    says([P.status.slowed, { from: "0.30", to: "0.22" }], [P.status.inside, { now: "0.27" }]);
    press(DEFAULT_PLAY_CONTROLS_LABELS.restart);
    says([P.status.before, { turns: "0.30", rim: "3.4" }]);
  });

  it("sets up the boy who runs onto a still roundabout, and the child who walked to the middle", async () => {
    renderWithProviders(<RoundaboutPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    says([P.status.started, { to: "0.13" }]);
    act(() => fireEvent.click(buttons[1]));
    says([P.status.same, { to: "0.33" }], [P.status.inside, { now: "0.42" }]);
  });

  it("previews the jump, no controls", async () => {
    renderWithProviders(<RoundaboutPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

/**
 * The page about the jump on a scale against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; the reading in every part of the jump, held by the
 * slider "Moment"; a jump run to its end and once more; less depth, less force and a deeper touchdown; the check cases'
 * "Set it up"; and the preview.
 *
 * The jump is run on faked animation frames.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { ForceplatePage, ForceplatePreview } from "./forceplate-page";

const X = E.forceplate;
const P = X.play;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent)
    .join(" ");
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const scene = () => screen.findByRole("img", { name: X.view_scene });

/** Lets so many tenths of a second go by, drawn one by one: each frame has to see what the last one set. */
async function passes(tenths: number) {
  for (let k = 0; k < tenths; k++) {
    await act(async () => {
      vi.advanceTimersByTime(100);
    });
  }
}

beforeEach(() => {
  mockExperiments();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("the jump on a scale", () => {
  it("draws the jumper, the curve and the trick, every equation explained, and stands still at first", async () => {
    renderWithProviders(<ForceplatePage />);
    await scene();
    expect(screen.getByRole("img", { name: X.view_chart })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_trick })).toBeInTheDocument();
    // Four in the model, two in how it is computed, one in the trick, six check cases.
    expect(legends()).toHaveLength(13);
    expect(status()).toContain(fill(P.status.before, { kg: "70" }));
    expect(screen.getByRole("button", { name: PLAY.start })).toBeInTheDocument();
  });

  it("shows less than the weight, more, less again, nothing, and more on landing", async () => {
    renderWithProviders(<ForceplatePage />);
    await scene();
    const lines: [number, string][] = [
      [0.26, fill(P.status.sinking, { least: "18" })],
      [0.42, P.status.braking],
      [0.5, fill(P.status.pushing, { most: "196" })],
      [0.65, P.status.last],
      [0.9, fill(P.status.flight, { flight: "0.55", height: "37" })],
      [1.3, fill(P.status.landing, { landing: "213" })],
      [2, P.status.rise],
    ];
    for (const [at, line] of lines) {
      setSlider(P.moment, at);
      expect(status()).toContain(line);
    }
  });

  it("jumps to the end, and once more from the start", async () => {
    vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance"] });
    renderWithProviders(<ForceplatePage />);
    await scene();
    act(() => fireEvent.click(screen.getByRole("radio", { name: E.play.speeds["1"] })));
    press(PLAY.start);
    await passes(5);
    expect(screen.getByRole("button", { name: PLAY.pause })).toBeInTheDocument();
    await passes(35);
    expect(status()).toContain(fill(P.status.after, { kg: "70", mean: "70" }));
    press(PLAY.start);
    await passes(2);
    expect(status()).toContain(fill(P.status.sinking, { least: "18" }));
  });

  it("jumps lower from half the depth or with less force, and stands still after every change", async () => {
    renderWithProviders(<ForceplatePage />);
    await scene();
    setSlider(P.depth, 13);
    expect(status()).toContain(fill(P.status.before, { kg: "70" }));
    setSlider(P.moment, 0.6);
    expect(status()).toContain(fill(P.status.flight, { flight: "0.44", height: "23" }));
    setSlider(P.depth, 26);
    setSlider(P.most, 2.2);
    setSlider(P.moment, 0.9);
    expect(status()).toContain(fill(P.status.flight, { flight: "0.43", height: "22" }));
  });

  it("sets the check cases up", async () => {
    renderWithProviders(<ForceplatePage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    expect(sliderText(P.lower)).toMatch(/^4/);
    act(() => fireEvent.click(buttons[4]));
    expect(sliderText(P.depth)).toMatch(/^20/);
    expect(sliderText(P.most)).toMatch(/^2\.5/);
    expect(sliderText(P.lower)).toMatch(/^0/);
  });

  it("previews the jump, no controls", async () => {
    renderWithProviders(<ForceplatePreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

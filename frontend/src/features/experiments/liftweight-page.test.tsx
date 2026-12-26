/**
 * The lift that lifts itself, the page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the
 * scene, the power and the trick, every equation explained; empty, full and level, both ways; a rope that slips; a ride and the
 * way back on the meter; a check case's "Set it up"; and the preview.
 *
 * The frames are the test's own, so the seconds of a ride take none.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { LiftweightPage, LiftweightPreview } from "./liftweight-page";

const M = E.liftweight;
const S = M.play.status;
const plain = (text: string | null | undefined) => (text ?? "").replaceAll("\u00a0", " ");
const fill = (line: string, values: Record<string, string>) =>
  plain(Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line));
/** The line under the sliders: the kit's tiles have empty status regions of their own, so it is found by its words. */
const says = (line: string, values: Record<string, string> = {}) =>
  waitFor(() => expect(screen.getAllByRole("status").map((e) => plain(e.textContent))).toContain(fill(line, values)));
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const scene = () => screen.findByRole("img", { name: M.view_scene });
const drawn = async () => plain((await scene()).textContent);

let frames: FrameRequestCallback[] = [];
let clock = 0;
/** Lets a ride run to its end; the loop counts from the browser's clock and takes at most so much a frame. */
function runOut() {
  clock = Math.max(clock, performance.now());
  for (let i = 0; i < 300 && frames.length > 0; i++) {
    const due = frames;
    frames = [];
    clock += 100;
    act(() => due.forEach((frame) => frame(clock)));
  }
}

beforeEach(() => {
  mockExperiments();
  frames = [];
  clock = 0;
  vi.stubGlobal("requestAnimationFrame", (frame: FrameRequestCallback) => frames.push(frame));
  vi.stubGlobal("cancelAnimationFrame", () => {
    frames = [];
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("the lift that lifts itself", () => {
  it("draws the scene, the power and the trick, every equation explained, the empty car going up", async () => {
    renderWithProviders(<LiftweightPage />);
    await scene();
    expect(screen.getByRole("img", { name: M.view_power })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: M.view_trick })).toBeInTheDocument();
    // Three in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(10);
    await says(S.gives_up, { kg: "360", kw: "2.2" });
    expect(await drawn()).toContain(fill(M.scene.gives, { kw: "2.2" }));
  });

  it("takes when the heavier side goes up, and gives back when it sinks", async () => {
    renderWithProviders(<LiftweightPage />);
    await scene();
    pick(M.play.down);
    await says(S.takes_down, { kg: "360", kw: "5.4" });
    press(M.play.full);
    await says(S.gives_down, { kg: "440", kw: "2.8" });
    pick(M.play.up);
    await says(S.takes_up, { kg: "440", kw: "6.4" });
  });

  it("is left with the friction when both sides weigh the same, or nearly", async () => {
    renderWithProviders(<LiftweightPage />);
    await scene();
    press(M.play.level);
    await says(S.even, { kw: "1.0" });
    setSlider(M.play.load, "320");
    await says(S.friction, { kg: "40", kw: "0.5" });
    setSlider(M.play.load, "280");
    await says(S.idle, { kg: "80" });
  });

  it("lets the rope slip without a counterweight, and with one too light or too heavy", async () => {
    renderWithProviders(<LiftweightPage />);
    await scene();
    setSlider(M.play.weight, "0");
    await says(S.none);
    expect(await drawn()).toContain(M.scene.slips);
    expect(screen.getByRole("button", { name: M.play.level })).toBeDisabled();
    setSlider(M.play.weight, "1800");
    await says(S.heavy, { ratio: "2.20", kg: "1,670" });
    press(M.play.full);
    setSlider(M.play.weight, "1000");
    await says(S.light, { ratio: "2.20", kg: "1,078" });
  });

  it("counts a ride up and the way back down on the meter", async () => {
    renderWithProviders(<LiftweightPage />);
    await scene();
    expect(await drawn()).toContain("0.0 Wh");
    press("Start");
    runOut();
    expect(await drawn()).toContain("15.3 Wh");
    // At the end of a ride the same button starts the way back.
    press("Start");
    runOut();
    await says(S.takes_down, { kg: "360", kw: "5.4" });
    expect(await drawn()).toContain("22.2 Wh");
  }, 60_000);

  it("sets up a case", async () => {
    renderWithProviders(<LiftweightPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[4]));
    await says(S.takes_down, { kg: "336", kw: "5.1" });
  });

  it("previews the riding lift, no controls", async () => {
    renderWithProviders(<LiftweightPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

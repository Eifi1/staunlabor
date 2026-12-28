/**
 * The page of the ton of stone on water against the engine's defaults (`src/test/experiments.ts`): the ball, the film's chart and the trick
 * drawn, every equation explained; the ball lying on its film; a push by hand-made frames, let go and turning on; the pump off; a larger
 * ball; too much water; a check case's "Set it up"; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { GranitefountainPage, GranitefountainPreview } from "./granitefountain-page";

const X = E.granitefountain;
const S = X.play.status;
/** Hard spaces as plain ones, on both sides. */
const plain = (text: string | null | undefined) => (text ?? "").replaceAll("\u00a0", " ");
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The page's own line among the status regions: the kit's tiles have empty ones of their own. */
const lines = () => screen.getAllByRole("status").map((element) => plain(element.textContent));
const says = (line: string, values: Record<string, string>) =>
  waitFor(() => expect(lines()).toContain(plain(fill(line, values))));
const scene = () => screen.findByRole("img", { name: X.view_scene });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));

/** Frames by hand, each a twentieth of a second; the loop's first one only sets its clock. */
let frames: FrameRequestCallback[] = [];
let now = 0;
const pass = (count: number) => {
  for (let i = 0; i < count; i += 1) {
    act(() => {
      now += 50;
      const due = frames;
      frames = [];
      due.forEach((frame) => frame(now));
    });
  }
};

beforeEach(() => {
  mockExperiments();
  frames = [];
  now = 0;
  vi.stubGlobal("requestAnimationFrame", (frame: FrameRequestCallback) => frames.push(frame));
  vi.stubGlobal("cancelAnimationFrame", () => {
    frames = [];
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("a ton of stone on water", () => {
  it("draws the ball, its film and the trick, every equation explained, and lies on 0.31 mm", async () => {
    renderWithProviders(<GranitefountainPage />);
    expect(plain((await scene()).textContent)).toContain("1.00 m, 1.44 t");
    expect(screen.getByRole("img", { name: X.view_chart })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_trick })).toBeInTheDocument();
    // Four in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    await says(S.floating, { film: "0.31", bar: "0.55" });
  });

  it("is pushed for three seconds and turns on by itself", { timeout: 60_000 }, async () => {
    renderWithProviders(<GranitefountainPage />);
    await scene();
    press(X.play.push);
    pass(21);
    expect(
      lines().some((line) => line.startsWith(plain(S.pushing.split("{{rpm}}")[0].replace("{{push}}", "50")))),
    ).toBe(true);
    pass(120);
    expect(lines().some((line) => line.includes(plain(S.running.split("{{min}}")[1].split("{{rpm}}")[0])))).toBe(true);
  });

  it("lies on stone with the pump off, and no hand turns it", { timeout: 60_000 }, async () => {
    renderWithProviders(<GranitefountainPage />);
    await scene();
    press(X.play.pump_off);
    await says(S.dry, { friction: "8.5", push: "50" });
    press(X.play.push);
    pass(80);
    await says(S.dry, { friction: "8.5", push: "50" });
    expect((await scene()).textContent).toContain(X.scene.dry);
    press(X.play.pump_on);
    await says(S.floating, { film: "0.31", bar: "0.55" });
  });

  it("carries a ball of two metres on 0.24 mm, and says where more water no longer helps", async () => {
    renderWithProviders(<GranitefountainPage />);
    await scene();
    setSlider(X.play.diameter_m, 2);
    await says(S.floating, { film: "0.24", bar: "1.09" });
    setSlider(X.play.diameter_m, 1);
    setSlider(X.play.flow_l_min, 180);
    await says(S.flooded, { film: "0.39", estimate: "0.26", most: "125" });
  });

  it("sets up the ball in Virginia and the one on less water", async () => {
    renderWithProviders(<GranitefountainPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    await waitFor(() => expect(sliderText(X.play.diameter_m)).toMatch(/^2\.65\b/));
    act(() => fireEvent.click(buttons[3]));
    await says(S.floating, { film: "0.18", bar: "0.55" });
  });

  it("previews the ball pushed and turning, no controls", async () => {
    renderWithProviders(<GranitefountainPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

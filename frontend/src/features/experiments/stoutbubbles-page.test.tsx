/**
 * The sinking bubbles' page against the engine's defaults (`src/test/experiments.ts`): the glass and its charts, every equation explained; the
 * wall upright and leaning inwards; the bubbles moving on faked frames and standing still; a check case's "Set it up"; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { StoutbubblesPage, StoutbubblesPreview } from "./stoutbubbles-page";

const X = E.stoutbubbles;
const S = X.play.status;
const plain = (text: string | null | undefined) => (text ?? "").replaceAll("\u00a0", " ");
const fill = (line: string, values: Record<string, string>) =>
  plain(Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line));
/** The line beside the drawing: the kit's tiles have empty status regions of their own, so it is found by its words. */
const lines = () => screen.getAllByRole("status").map((element) => plain(element.textContent));
const says = (line: string, values: Record<string, string>) =>
  waitFor(() => expect(lines()).toContain(fill(line, values)));
const glass = () => screen.findByRole("img", { name: X.view_scene });
const PINT = { net: "34.3", stream: "35.2", own: "0.99" };

/** Frames by hand, each a twentieth of a second: the page's clock stands until they come. */
let frames: FrameRequestCallback[] = [];
let now = 0;
const passFrames = (count: number) => {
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

describe("the bubbles that sink", () => {
  it("draws the glass and the charts, every equation explained", async () => {
    renderWithProviders(<StoutbubblesPage />);
    expect(await glass()).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_chart })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_tug })).toBeInTheDocument();
    // One in the model, three in how it is computed, six check cases.
    expect(legends()).toHaveLength(10);
    await says(S.sink, PINT);
  });

  it("lets the bubbles rise at an upright wall and at one that leans inwards", async () => {
    renderWithProviders(<StoutbubblesPage />);
    await glass();
    setSlider(X.play.angle, "0");
    await says(S.upright, { own: "0.99" });
    expect(plain((await glass()).textContent)).toContain(plain(X.scene.no_film));
    setSlider(X.play.angle, "-15");
    await says(S.over, { own: "0.99" });
    setSlider(X.play.angle, "5");
    await says(S.sink, { net: "16.2", stream: "17.2", own: "0.99" });
  });

  it("moves the bubbles until the reader stops them", async () => {
    renderWithProviders(<StoutbubblesPage />);
    const scene = await glass();
    passFrames(2);
    const before = scene.innerHTML;
    passFrames(4);
    expect(scene.innerHTML).not.toBe(before);
    act(() => fireEvent.click(screen.getByRole("button", { name: DEFAULT_PLAY_CONTROLS_LABELS.pause })));
    const stopped = scene.innerHTML;
    passFrames(4);
    expect(scene.innerHTML).toBe(stopped);
  });

  it("sets up the paper's larger bubble", async () => {
    renderWithProviders(<StoutbubblesPage />);
    await glass();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    await says(S.sink, { net: "52.1", stream: "55.9", own: "3.96" });
  });

  it("previews the glass, no controls", async () => {
    renderWithProviders(<StoutbubblesPreview paused />);
    expect(await glass()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

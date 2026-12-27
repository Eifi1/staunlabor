/**
 * The door handle's page against the engine's defaults (`src/test/experiments.ts`): the drawings, every equation explained; the
 * walk up to the spark and the touch that follows; soles that conduct and leave nothing to feel; the thresholds between; the check
 * cases' "Set it up"; and the preview. Frames are stepped by hand.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { DoorhandlePage, DoorhandlePreview } from "./doorhandle-page";
import { useTried } from "./tried";

const D = E.doorhandle;
const P = D.play;
const S = P.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The whole status line: the steps, the spark or none, and what is felt. */
const line = (steps: string, volts: string, gap: string | null, level: "under" | "maybe" | "felt" | "painful") =>
  [fill(S.steps, { steps }), gap ? fill(S.spark, { volts, gap }) : fill(S.no_spark, { volts }), S[level]].join(" ");
/** Waits until one of the page's status regions reads `text`, hard spaces and all. */
const says = (text: string) =>
  waitFor(() => expect(screen.getAllByRole("status").map((element) => element.textContent)).toContain(text));
const scene = () => screen.findByRole("img", { name: D.view_scene });

let frames: FrameRequestCallback[] = [];
let now = 0;
/** Plays `seconds` of the page, 50 ms a frame. */
function passSeconds(seconds: number) {
  for (let k = 0; k < seconds * 20; k += 1) {
    now += 50;
    const due = frames;
    frames = [];
    act(() => due.forEach((frame) => frame(now)));
  }
}

beforeEach(() => {
  useTried.getState().forget();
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

describe("the shock from the door handle", () => {
  it("draws the walk, the finger and the charts, every equation explained", async () => {
    renderWithProviders(<DoorhandlePage />);
    expect(await scene()).toBeInTheDocument();
    for (const name of [D.view_spark, D.view_voltage, D.view_current, D.view_ladder]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // Three in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(10);
    await says(line("15", "10.0\u00a0kV", "2.51", "painful"));
  });

  it("gathers charge on the way, sparks at the handle and is empty after it", async () => {
    renderWithProviders(<DoorhandlePage />);
    await scene();
    setSlider(P.steps, 4);
    // A change shows the moment of the spark.
    expect(await screen.findByTestId("spark")).toBeInTheDocument();
    expect(screen.getAllByTestId("charge").length).toBeGreaterThan(0);
    expect(screen.getByTestId("at-the-door")).toBeInTheDocument();
    act(() => fireEvent.click(screen.getByRole("button", { name: PLAY.run })));
    passSeconds(2);
    expect(screen.queryByTestId("spark")).not.toBeInTheDocument();
    expect(screen.queryByTestId("charge")).not.toBeInTheDocument();
  }, 60_000);

  it("leaves nothing to feel with ESD shoes", async () => {
    renderWithProviders(<DoorhandlePage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[5]));
    await says(line("15", "16\u00a0V", null, "under"));
    expect(screen.queryByTestId("spark")).not.toBeInTheDocument();
    expect(screen.getByText(P.no_gap.replace(/\u00a0/g, " "))).toBeInTheDocument();
  });

  it("says what can be felt after one, three and five steps", async () => {
    renderWithProviders(<DoorhandlePage />);
    await scene();
    setSlider(P.steps, 1);
    await says(line("1", "790\u00a0V", "0.05", "under"));
    setSlider(P.steps, 3);
    await says(line("3", "2.3\u00a0kV", "0.32", "maybe"));
    setSlider(P.steps, 5);
    await says(line("5", "3.8\u00a0kV", "0.66", "felt"));
  });

  it("previews the walk, no controls", async () => {
    renderWithProviders(<DoorhandlePreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

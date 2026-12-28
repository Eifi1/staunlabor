/**
 * The moving train's page against the engine's defaults (`src/test/experiments.ts`): both drawings, every equation explained; the fall on
 * hand-made frames down to the landing at the foot; a braking and a speeding train; the check cases' "Set it up"; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { E, legends, mockExperiments } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { MovingtrainPage, MovingtrainPreview } from "./movingtrain-page";

const M = E.movingtrain;
const S = M.play.status;
const plain = (text: string | null | undefined) => (text ?? "").replaceAll("\u00a0", " ");
const filled = (line: string, values: Record<string, string>) =>
  plain(line).replace(/\{\{(\w+)\}\}/g, (_, name: string) => values[name]);
/** The page's own line: the kit's tiles have empty status regions of their own. */
const lines = () => screen.getAllByRole("status").map((element) => plain(element.textContent));
const says = (line: string, values: Record<string, string> = {}) => expect(lines()).toContain(filled(line, values));
const car = () => screen.findByRole("img", { name: M.view_car });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const choose = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));

/** Frames by hand, each a twentieth of a second. */
let frames: FrameRequestCallback[] = [];
let now = 0;
const passSeconds = (seconds: number) => {
  for (let i = 0; i < seconds * 20; i += 1) {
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

describe("the ball in the moving train", () => {
  it("draws both views and holds the ball, every equation explained", async () => {
    renderWithProviders(<MovingtrainPage />);
    expect(await car()).toBeInTheDocument();
    expect(screen.getByRole("img", { name: M.view_platform })).toBeInTheDocument();
    says(S.ready);
    // Three in the model, one in how it is computed, one in the trick, six check cases.
    expect(legends()).toHaveLength(11);
  });

  it("lands the ball right below the gripper in a steady train", async () => {
    renderWithProviders(<MovingtrainPage />);
    await car();
    press(PLAY.restart);
    passSeconds(6);
    says(S.landed_below, { time: "0.55" });
    expect((await car()).textContent).toContain(M.scene.foot);
  }, 180_000);

  it("lands it ahead in a braking train and behind in a speeding one", async () => {
    renderWithProviders(<MovingtrainPage />);
    await car();
    choose(M.play.rides.brakes);
    press(PLAY.restart);
    passSeconds(6);
    says(S.landed_ahead, { time: "0.55", way: "17.6" });
    choose(M.play.rides.gains);
    says(S.landed_behind, { time: "0.55", way: "17.6" });
  }, 180_000);

  it("sets up the train that stands before the landing and lets the ball go", async () => {
    renderWithProviders(<MovingtrainPage />);
    await car();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[5]));
    passSeconds(6);
    says(S.landed_ahead, { time: "0.55", way: "35.3" });
  }, 180_000);

  it("previews the view from the platform, no controls", async () => {
    renderWithProviders(<MovingtrainPreview paused />);
    expect(await screen.findByRole("img", { name: M.view_platform })).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

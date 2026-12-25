/**
 * The page "The picture that keeps looking" against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings and every equation explained; the start, 30° aside; both looking from straight
 * ahead; past people's limit; Mona Lisa's gaze, which goes past everybody; the walk on faked frames, ended by the slider; a
 * check case's "Set it up"; the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, within } from "@testing-library/react";
import { E, legends, mockExperiments, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { FollowinggazePage, FollowinggazePreview } from "./followinggaze-page";
import { figures, type Visit } from "./simulate/followinggaze";

const X = E.followinggaze;
const S = X.play.status;
/** The words with their values, the no-break spaces as plain ones. */
const fill = (line: string, values: Record<string, string> = {}) =>
  Object.entries(values)
    .reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line)
    .replaceAll("\u00a0", " ");
/** The page's own line; the kit's tiles have `status` regions of their own. */
const status = () => (document.querySelector("p[role=status]")?.textContent ?? "").replaceAll("\u00a0", " ");
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const scene = () => screen.findByRole("img", { name: X.view.faces });
/** Types a value into a slider's field. */
const type = (label: string, unit: string, value: string) => {
  const field = screen.getByRole("textbox", { name: `${label} (${unit})` });
  fireEvent.change(field, { target: { value } });
  fireEvent.blur(field);
};
const START: Visit = { angle_deg: 30, gaze_deg: 0, distance_m: 2 };
/** How far past the visitor a gaze goes, as the page writes it. */
const past = (which: "picture_deg" | "head_deg", change: Partial<Visit> = {}) => ({
  deg: Math.abs(figures({ ...START, ...change })[which]).toFixed(1),
});

/** The frames the page asks for, given to it by hand: `run(s)` lets so many seconds of real time pass. */
let frames: FrameRequestCallback[] = [];
let time = 0;
const run = (seconds: number) =>
  act(() => {
    // The first frame only sets the loop's clock; a frame counts for 50 ms at the most.
    for (let n = 0; n <= Math.ceil(seconds / 0.05); n++) {
      time += 50;
      const due = frames;
      frames = [];
      due.forEach((frame) => frame(time));
    }
  });

beforeEach(() => {
  mockExperiments();
  frames = [];
  time = 0;
  vi.stubGlobal("requestAnimationFrame", (frame: FrameRequestCallback) => frames.push(frame));
  vi.stubGlobal("cancelAnimationFrame", () => {
    frames = [];
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("the picture that keeps looking", () => {
  it("draws both faces, the room and the chart, every equation explained", async () => {
    renderWithProviders(<FollowinggazePage />);
    const faces = within(await scene());
    expect(faces.getByTestId("frame")).toBeInTheDocument();
    expect(faces.getByText(X.view.meets)).toBeInTheDocument();
    expect(faces.getByText(fill(X.view.past, past("head_deg")))).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view.room })).toBeInTheDocument();
    expect(status()).toBe(`${S.picture_meets} ${fill(S.head_left, past("head_deg"))}`);
    // Four in the model, one in how it is computed, five check cases.
    expect(legends()).toHaveLength(10);
  });

  it("has both look at one from straight ahead", async () => {
    renderWithProviders(<FollowinggazePage />);
    await scene();
    type(X.play.angle, "°", "0");
    expect(status()).toBe(`${S.picture_meets} ${S.head_meets}`);
  });

  it("says where people's impression ended", async () => {
    renderWithProviders(<FollowinggazePage />);
    await scene();
    type(X.play.angle, "°", "-50");
    const right = fill(S.head_right, past("head_deg", { angle_deg: -50 }));
    expect(status()).toBe(`${S.picture_meets} ${right} ${fill(S.beyond, { deg: "38" })}`);
    type(X.play.angle, "°", "-38");
    expect(status()).not.toContain(fill(S.beyond, { deg: "38" }));
  });

  it("looks past everybody with Mona Lisa's gaze, and at one again with a straight one", async () => {
    renderWithProviders(<FollowinggazePage />);
    await scene();
    press(fill(X.play.lisa, { deg: "15.4" }));
    expect(sliderText(X.play.gaze)).toMatch(/^15\.4/);
    expect(status()).toContain(fill(S.picture_right, past("picture_deg", { gaze_deg: 15.4 })));
    press(X.play.straight);
    expect(status()).toContain(S.picture_meets);
  });

  it("walks from where the visitor stands until he takes the slider", async () => {
    renderWithProviders(<FollowinggazePage />);
    await scene();
    run(1);
    expect(sliderText(X.play.angle)).toMatch(/^30/);
    press("Start");
    // A second of the way to and fro: from 30° to some 47°.
    run(1);
    const reached = Number.parseFloat(sliderText(X.play.angle) ?? "");
    expect(reached).toBeGreaterThan(42);
    expect(reached).toBeLessThan(52);
    type(X.play.angle, "°", "10");
    run(1);
    expect(sliderText(X.play.angle)).toMatch(/^10/);
  });

  it("sets a check case up: Mona Lisa from 66 cm", async () => {
    renderWithProviders(<FollowinggazePage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(5);
    act(() => fireEvent.click(buttons[2]));
    expect(sliderText(X.play.distance)).toMatch(/^0\.66/);
    const front = { angle_deg: 0, gaze_deg: 15.4, distance_m: 0.66 };
    expect(status()).toBe(
      `${fill(S.picture_right, past("picture_deg", front))} ${fill(S.head_right, past("head_deg", front))}`,
    );
  });

  it("previews the walk, no controls", async () => {
    renderWithProviders(<FollowinggazePreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

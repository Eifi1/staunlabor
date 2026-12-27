/**
 * What a mirror swaps, the page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the
 * drawings, every equation explained; the nose before you turn, the hand after walking round, the head after going over; the
 * running turn on frames of the test's own; the corner with its slider; a check case's "Set it up"; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { MirrorswapPage, MirrorswapPreview } from "./mirrorswap-page";

const M = E.mirrorswap;
/** The page's own line: the kit's tiles have `status` regions of their own, empty ones. */
const says = (text: string) => {
  const spoken = screen.getAllByRole("status").map((element) => element.textContent);
  expect(spoken).toContain(text);
};
const choose = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const scene = () => screen.findByRole("img", { name: M.view_scene });

let frames: FrameRequestCallback[] = [];
let now = 0;
/** Lets `seconds` pass, twenty frames a second. */
const pass = (seconds: number) => {
  for (let i = 0; i < seconds * 20; i++) {
    now += 50;
    const due = frames;
    frames = [];
    act(() => due.forEach((frame) => frame(now)));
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

describe("what a mirror swaps", () => {
  it("draws the scene and the sheets, every equation explained, and says it is the nose", async () => {
    renderWithProviders(<MirrorswapPage />);
    await scene();
    expect(screen.getByRole("img", { name: M.view_sheets })).toBeInTheDocument();
    // Four in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    says(M.play.status.only_nose);
    expect(screen.queryByRole("slider", { name: M.play.joint })).not.toBeInTheDocument();
  });

  it("swaps the hand once you have walked round, and the head once you have gone over", async () => {
    renderWithProviders(<MirrorswapPage />);
    await scene();
    setSlider(M.play.angle, "90");
    await waitFor(() => says(M.play.status.between));
    setSlider(M.play.angle, "180");
    await waitFor(() => says(M.play.status.only_hand));
    choose(M.play.turns.over);
    await waitFor(() => says(M.play.status.only_head));
  });

  it("turns by itself for four seconds and stands still at half a turn", async () => {
    renderWithProviders(<MirrorswapPage />);
    await scene();
    act(() => fireEvent.click(screen.getByRole("button", { name: "Start" })));
    pass(2);
    says(M.play.status.between);
    pass(3);
    says(M.play.status.only_hand);
  });

  it("swaps the head on the floor and the hand at the side, without a turn", async () => {
    renderWithProviders(<MirrorswapPage />);
    await scene();
    choose(M.play.mirrors.floor);
    await waitFor(() => says(M.play.status.only_head));
    choose(M.play.mirrors.side);
    await waitFor(() => says(M.play.status.only_hand));
  });

  it("shows you unmirrored in a corner of two mirrors, tilted with its edge", async () => {
    renderWithProviders(<MirrorswapPage />);
    await scene();
    choose(M.play.mirrors.corner);
    await waitFor(() => says(M.play.status.rotatable));
    setSlider(M.play.angle, "180");
    await waitFor(() => says(M.play.status.all_same));
    setSlider(M.play.joint, "30");
    await waitFor(() => says(M.play.status.rotatable));
  });

  it("sets up a check case", async () => {
    renderWithProviders(<MirrorswapPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    await waitFor(() => says(M.play.status.only_head));
  });

  it("previews the turn, no controls", async () => {
    renderWithProviders(<MirrorswapPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

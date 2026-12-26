/**
 * The page of the wall against the slope against the engine's defaults (`src/test/experiments.ts`): the scene, the chart and the
 * trick, every equation explained; the wall that slides in the rain, the one with holes, the one wide enough and the ones too weak
 * from the start, sliding and tipping; a check case's "Set it up"; and the preview.
 *
 * The frames are the test's own, so the rain takes none.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { RetainingwallPage, RetainingwallPreview } from "./retainingwall-page";

const M = E.retainingwall;
const S = M.play.status;
const plain = (text: string | null | undefined) => (text ?? "").replaceAll("\u00a0", " ");
const fill = (line: string, values: Record<string, string>) =>
  plain(Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line));
/** The line under the water: the kit's tiles have empty status regions of their own, so it is found by its words. */
const says = (...parts: string[]) =>
  waitFor(() =>
    expect(screen.getAllByRole("status").map((e) => plain(e.textContent))).toContain(parts.map(plain).join(" ")),
  );
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const choose = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const scene = () => screen.findByRole("img", { name: M.view_scene });

let frames: FrameRequestCallback[] = [];
let clock = 0;
/** Lets the rain fall to its end; the loop counts from the browser's clock and takes at most so much a frame. */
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

describe("the wall against the slope", () => {
  it("draws the scene, the chart and the trick, every equation explained, and the wall holds without water", async () => {
    renderWithProviders(<RetainingwallPage />);
    await scene();
    expect(screen.getByRole("img", { name: M.view_factor })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: M.view_push })).toBeInTheDocument();
    // Four in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    await says(fill(S.holds, { level: "0.00", factor: "1.54" }));
    expect(screen.queryByTestId("water")).not.toBeInTheDocument();
  });

  it("slides once the water stands half way up", async () => {
    renderWithProviders(<RetainingwallPage />);
    await scene();
    press("Start");
    runOut();
    await says(fill(S.gave_slide, { level: "1.01" }));
  }, 60_000);

  it("lets the water out of the holes and holds", async () => {
    renderWithProviders(<RetainingwallPage />);
    await scene();
    choose(M.play.holes_open);
    press("Start");
    runOut();
    await says(fill(S.holds, { level: "0.10", factor: "1.51" }), S.drained);
    expect(screen.getByTestId("outflow")).toBeInTheDocument();
  }, 60_000);

  it("holds with a foot wide enough for the water to the top", async () => {
    renderWithProviders(<RetainingwallPage />);
    await scene();
    press(M.play.enough);
    expect(screen.getByRole("slider", { name: M.play.foot })).toHaveValue("2.78");
    setSlider(M.play.water, "2");
    await says(fill(S.holds, { level: "2.00", factor: "1.00" }), S.even_full);
  });

  it("tips where the foot is narrow and rough, and says when a wall is too weak without water", async () => {
    renderWithProviders(<RetainingwallPage />);
    await scene();
    setSlider(M.play.foot, "0.7");
    setSlider(M.play.grip, "0.7");
    setSlider(M.play.water, "1.5");
    await says(fill(S.gave_tip, { level: "1.03" }));
    setSlider(M.play.foot, "0.5");
    await says(S.weak_tip);
    setSlider(M.play.foot, "1");
    setSlider(M.play.grip, "0.3");
    await says(S.weak_slide);
    setSlider(M.play.height, "4");
    expect(screen.getByRole("button", { name: M.play.enough })).toBeDisabled();
  });

  it("sets up a case", async () => {
    renderWithProviders(<RetainingwallPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[5]));
    expect(screen.getByRole("slider", { name: M.play.foot })).toHaveValue("0.7");
    await says(fill(S.holds, { level: "0.00", factor: "1.38" }));
  });

  it("previews the water behind the wall, no controls", async () => {
    renderWithProviders(<RetainingwallPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.getByTestId("water")).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

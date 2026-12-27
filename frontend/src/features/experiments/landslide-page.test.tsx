/**
 * The page of the slope after the rain against the engine's defaults (`src/test/experiments.ts`): the scene, the fortnight and the
 * trick, every equation explained; the slope that slides, the one with roots, the gentle one and the one too steep; why a slope held;
 * a check case's "Set it up"; and the preview.
 *
 * The frames are the test's own, so the days of rain take none.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { LandslidePage, LandslidePreview } from "./landslide-page";

const M = E.landslide;
const S = M.play.status;
const plain = (text: string | null | undefined) => (text ?? "").replaceAll("\u00a0", " ");
const fill = (line: string, values: Record<string, string>) =>
  plain(Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line));
/** The line under the day: the kit's tiles have empty status regions of their own, so it is found by its words. */
const says = (...parts: string[]) =>
  waitFor(() =>
    expect(screen.getAllByRole("status").map((e) => plain(e.textContent))).toContain(parts.map(plain).join(" ")),
  );
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const scene = () => screen.findByRole("img", { name: M.view_scene });
const slid = () => screen.getByTestId("soil").getAttribute("data-slid");

let frames: FrameRequestCallback[] = [];
let clock = 0;
/** Lets the days run out; the loop counts from the browser's clock and takes at most so much a frame. */
function runOut() {
  clock = Math.max(clock, performance.now());
  for (let i = 0; i < 400 && frames.length > 0; i++) {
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

describe("the slope after the rain", () => {
  it("draws the scene, the fortnight and the trick, every equation explained, and the dry slope holds", async () => {
    renderWithProviders(<LandslidePage />);
    await scene();
    expect(screen.getByRole("img", { name: M.view_factor })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: M.view_trick })).toBeInTheDocument();
    // Five in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    await says(fill(S.holds, { day: "0.0", factor: "1.35" }));
    expect(slid()).toBe("false");
  });

  it("slides after four days of rain", async () => {
    renderWithProviders(<LandslidePage />);
    await scene();
    press("Start");
    runOut();
    await says(fill(S.slid, { day: "4.1", level: "0.47" }));
    expect(slid()).toBe("true");
  }, 60_000);

  it("holds with roots and on a gentle slope, even full of water", async () => {
    renderWithProviders(<LandslidePage />);
    await scene();
    press(M.play.rooted);
    expect(screen.getByTestId("roots")).toBeInTheDocument();
    setSlider(M.play.day, "7");
    await says(fill(S.holds, { day: "7.0", factor: "1.66" }), S.even_full);
    press(M.play.bare);
    press(M.play.gentle);
    expect(screen.queryByTestId("roots")).not.toBeInTheDocument();
    setSlider(M.play.day, "7");
    await says(fill(S.holds, { day: "7.0", factor: "1.41" }), S.even_full);
  });

  it("says why a slope held, and that a steep one does not hold even dry", async () => {
    renderWithProviders(<LandslidePage />);
    await scene();
    setSlider(M.play.rain, "40");
    setSlider(M.play.day, "7");
    await says(fill(S.holds, { day: "7.0", factor: "1.00" }), fill(S.too_short, { level: "0.47" }));
    setSlider(M.play.rain, "30");
    setSlider(M.play.day, "14");
    await says(fill(S.holds, { day: "14.0", factor: "1.32" }), fill(S.too_little, { level: "0.47" }));
    setSlider(M.play.rain, "0");
    expect(screen.queryByTestId("rain")).not.toBeInTheDocument();
    setSlider(M.play.day, "14");
    await says(fill(S.holds, { day: "14.0", factor: "1.35" }), S.no_rain);
    setSlider(M.play.slope, "40");
    await says(fill(S.too_steep, { factor: "0.93" }));
  });

  it("sets up a case", async () => {
    renderWithProviders(<LandslidePage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    expect(screen.getByRole("slider", { name: M.play.slope })).toHaveValue("35");
    expect(screen.getByTestId("roots")).toBeInTheDocument();
    await says(fill(S.holds, { day: "0.0", factor: "1.32" }));
  });

  it("previews the soil on its way down, no controls", async () => {
    renderWithProviders(<LandslidePreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(slid()).toBe("true");
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

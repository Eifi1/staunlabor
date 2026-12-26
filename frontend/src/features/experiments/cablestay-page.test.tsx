/**
 * The cable-stayed bridge's page against the engine's defaults (`src/test/experiments.ts`): the drawing, the chart, every
 * equation explained; the arrangements; the pylon's height; the bridge growing pair by pair; the check cases' "Set it up"; and
 * the preview.
 *
 * The frames are the test's own, so the building takes no time.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { CablestayPage, CablestayPreview } from "./cablestay-page";
import { useTried } from "./tried";

const C = E.cablestay;
const S = C.play.status;
const NBSP = "\u00a0";
const fill = (text: string, values: Record<string, string>) =>
  Object.entries(values).reduce((line, [key, value]) => line.replaceAll(`{{${key}}}`, value), text);
/** The page's own line among the `status` regions (the tiles have some of their own), its hard spaces kept. */
const says = (text: string) =>
  waitFor(() => expect(screen.getAllByRole("status").map((element) => element.textContent)).toContain(text));
const done = (pylon: string, deck: string) =>
  says(fill(S.done, { pylon: `${pylon}${NBSP}MN`, deck: `${deck}${NBSP}MN` }));
const building = (built: string, deck: string) => says(fill(S.building, { built, all: "8", deck }));
const bridge = () => screen.findByRole("img", { name: C.view_scene });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
/** The arrangements can all be unpressed (the slider stands in between), so the kit makes them buttons, not radios. */
const arrangement = (name: string) => screen.getByRole("button", { name });

let frames: FrameRequestCallback[] = [];
let clock = 0;
/** Lets so many frames of a tenth of a second go by. */
function run(count: number) {
  clock = Math.max(clock, performance.now());
  for (let i = 0; i < count && frames.length > 0; i++) {
    const due = frames;
    frames = [];
    clock += 100;
    act(() => due.forEach((frame) => frame(clock)));
  }
}
const steps = () => screen.getByTestId("pressure").querySelectorAll("rect").length;

beforeEach(() => {
  useTried.getState().forget();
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

describe("the bridge on slanting cables", () => {
  it("draws the bridge and the chart, every equation explained", async () => {
    renderWithProviders(<CablestayPage />);
    expect(await bridge()).toBeInTheDocument();
    expect(screen.getByRole("img", { name: C.view_chart })).toBeInTheDocument();
    // Three in the model, two in how it is computed, five check cases.
    expect(legends()).toHaveLength(10);
    await done("20.0", "11.1");
    expect(arrangement(C.play.fan)).toHaveAttribute("aria-pressed", "true");
    // Eight steps on either side.
    expect(steps()).toBe(16);
  });

  it("presses the road twice as hard as a harp", async () => {
    renderWithProviders(<CablestayPage />);
    await bridge();
    press(C.play.harp);
    await done("20.0", "22.2");
    // The slider that spreads the cables has no name for a value in between.
    setSlider(C.play.spread, 35);
    for (const name of [C.play.fan, C.play.semi, C.play.harp])
      expect(arrangement(name)).toHaveAttribute("aria-pressed", "false");
  });

  it("presses harder with a lower pylon, and shows the ring only where the chart reaches", async () => {
    renderWithProviders(<CablestayPage />);
    await bridge();
    expect(screen.getByTestId("own")).toBeInTheDocument();
    setSlider(C.play.height, 20);
    await done("20.0", "25.0");
    setSlider(C.play.arm, 300);
    await done("60.0", "225.0");
    expect(screen.queryByTestId("own")).not.toBeInTheDocument();
  });

  it("stands with any number of pairs, and a finished bridge stays finished with more cables", async () => {
    renderWithProviders(<CablestayPage />);
    await bridge();
    setSlider(C.play.cables, 12);
    await done("20.0", "11.1");
    setSlider(C.play.cables, 8);
    setSlider(C.play.built, 1);
    await building("1", `174${NBSP}kN`);
    setSlider(C.play.built, 4);
    await building("4", `2.78${NBSP}MN`);
  });

  it("is built anew from the pylon outwards", async () => {
    renderWithProviders(<CablestayPage />);
    await bridge();
    press(PLAY.start);
    expect(steps()).toBe(2);
    await building("1", `174${NBSP}kN`);
    for (let k = 0; k < 40 && steps() < 4; k++) run(1);
    await building("2", `694${NBSP}kN`);
    // A number set by hand stops the building.
    setSlider(C.play.built, 7);
    run(20);
    expect(steps()).toBe(14);
    press(PLAY.run);
    for (let k = 0; k < 40 && steps() < 16; k++) run(1);
    await done("20.0", "11.1");
    expect(screen.getByRole("button", { name: PLAY.start })).toBeEnabled();
  });

  it("lets a number of pairs be typed while the bridge grows", async () => {
    renderWithProviders(<CablestayPage />);
    await bridge();
    press(PLAY.start);
    const field = screen.getByRole("textbox", { name: C.play.built });
    act(() => field.focus());
    fireEvent.change(field, { target: { value: "5" } });
    run(20);
    expect(field).toHaveValue("5");
    fireEvent.blur(field);
    expect(steps()).toBe(10);
  });

  it("sets up the check cases", async () => {
    renderWithProviders(<CablestayPage />);
    await bridge();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(5);
    act(() => fireEvent.click(buttons[2]));
    await done("30.0", "22.5");
    act(() => fireEvent.click(buttons[4]));
    await done("20.0", "11.5");
    expect(arrangement(C.play.harp)).toHaveAttribute("aria-pressed", "true");
  });

  it("previews the bridge, no controls", async () => {
    renderWithProviders(<CablestayPreview paused />);
    expect(await bridge()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

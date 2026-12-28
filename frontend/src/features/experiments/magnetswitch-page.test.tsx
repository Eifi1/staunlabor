/**
 * The switchable magnet's page against the engine's defaults (`src/test/experiments.ts`): the scene, the charts, every equation explained;
 * the knob turned by the buttons and stopped by a slider; every sentence of the status line at a setting that gives it; the check
 * cases' "Set it up"; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { MagnetswitchPage, MagnetswitchPreview } from "./magnetswitch-page";

const X = E.magnetswitch;
const P = X.play;
const S = P.status;
const plain = (text: string | null | undefined) => (text ?? "").replaceAll("\u00a0", " ");
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The line beside the drawing: the kit's tiles have empty status regions of their own, so it is found by its words. */
const lines = () => screen.getAllByRole("status").map((element) => plain(element.textContent));
const says = (line: string, values: Record<string, string> = {}) =>
  waitFor(() => expect(lines()).toContain(plain(fill(line, values))));
const scene = () => screen.findByRole("img", { name: X.view_scene });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const held = () => screen.getByTestId("plate").getAttribute("data-held");
const count = (lines: "inside" | "through") => screen.queryAllByTestId(lines).length;

/** Frames by hand, each a twentieth of a second: the knob stands until they come. */
let frames: FrameRequestCallback[] = [];
let now = 0;
const passSeconds = (length: number) => {
  for (let i = 0; i < length * 20; i += 1) {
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

describe("the magnet with a switch", () => {
  it("draws the magnet holding its plate and the charts, every equation explained", async () => {
    renderWithProviders(<MagnetswitchPage />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_pull })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_moment })).toBeInTheDocument();
    // Four in the model, one in how it is computed, two in the trick, six check cases.
    expect(legends()).toHaveLength(13);
    await says(S.holds, { angle: "0", pull: "334.4", weight: "98.1" });
    expect(held()).toBe("true");
    // Eight lines are both magnets' whole flux: seven go through the plate, the rest leaks through the slits.
    expect([count("through"), count("inside")]).toEqual([7, 0]);
  });

  it("turns to off by the button, and back on", async () => {
    renderWithProviders(<MagnetswitchPage />);
    await scene();
    press(P.turn_off);
    passSeconds(4);
    await says(S.off);
    expect(held()).toBe("false");
    expect([count("through"), count("inside")]).toEqual([0, 4]);
    press(P.turn_on);
    passSeconds(4);
    await says(S.holds, { angle: "0", pull: "334.4", weight: "98.1" });
  }, 180_000);

  it("keeps a quarter of the pull half way, too little for the load", async () => {
    renderWithProviders(<MagnetswitchPage />);
    await scene();
    press(P.turn_half);
    passSeconds(3);
    await says(S.falls, { angle: "90", pull: "83.6", weight: "98.1" });
    expect(screen.getByRole("button", { name: P.turn_half })).toBeDisabled();
    // The plate is on the floor: each torque's tile says which case it is for.
    for (const [label, torque] of [
      [P.moment, "0.037"],
      [P.air_moment, "0.429"],
    ]) {
      let tile: HTMLElement | null = screen.getByText(label);
      while (tile && !/\d/.test(tile.textContent ?? "")) tile = tile.parentElement;
      expect(plain(tile?.textContent)).toContain(torque);
    }
    setSlider(P.load, 5);
    await says(S.holds, { angle: "90", pull: "83.6", weight: "49.0" });
    expect([count("through"), count("inside")]).toEqual([4, 0]);
  }, 180_000);

  it("stops the knob as soon as a slider is moved", async () => {
    renderWithProviders(<MagnetswitchPage />);
    await scene();
    press(P.turn_off);
    passSeconds(1);
    setSlider(P.angle, 30);
    passSeconds(2);
    expect(screen.getByRole("slider", { name: P.angle })).toHaveValue("30");
    expect(held()).toBe("true");
  });

  it("says when a load is too heavy even fully on, and leaves its line out of the chart", async () => {
    renderWithProviders(<MagnetswitchPage />);
    await scene();
    expect(screen.getByText(X.chart.load)).toBeInTheDocument();
    setSlider(P.load, 40);
    await says(S.heavy, { most: "334.4", weight: "392.3" });
    expect(screen.queryByText(X.chart.load)).not.toBeInTheDocument();
    expect(held()).toBe("false");
  });

  it("sets up the check cases", async () => {
    renderWithProviders(<MagnetswitchPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[2]));
    await says(S.off);
    act(() => fireEvent.click(buttons[0]));
    await says(S.holds, { angle: "0", pull: "263.0", weight: "98.1" });
  });

  it("previews the magnet, no controls", async () => {
    renderWithProviders(<MagnetswitchPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(held()).toBe("true");
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

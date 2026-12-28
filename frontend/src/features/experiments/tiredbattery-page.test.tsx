/**
 * The tired battery's page against the engine's defaults (`src/test/experiments.ts`): the scene, both charts, every equation
 * explained; the charge down to where the torch and then the clock stop; the frost; a weak torch that outlasts the clock; the run
 * on hand-made frames; the check cases' "Set it up"; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { TiredbatteryPage, TiredbatteryPreview } from "./tiredbattery-page";
import { useTried } from "./tried";

const F = E.tiredbattery;
const S = F.play.status;
const plain = (text: string | null | undefined) => (text ?? "").replaceAll("\u00a0", " ");
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The line beside the drawing: the kit's tiles have empty status regions of their own, so it is found by its words. */
const lines = () => screen.getAllByRole("status").map((element) => plain(element.textContent));
const says = (line: string, values: Record<string, string>) =>
  waitFor(() => expect(lines()).toContain(plain(fill(line, values))));
const scene = () => screen.findByRole("img", { name: F.view_scene });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));

/** Frames by hand, each a twentieth of a second: the page's loop counts no longer step. */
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

describe("the battery that is empty for the torch and fine for the clock", () => {
  it("draws the scene and both charts, every equation explained", async () => {
    renderWithProviders(<TiredbatteryPage />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.getByRole("img", { name: F.view_power })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: F.view_voltage })).toBeInTheDocument();
    // Three in the model, two in how it is computed, one in the trick, six check cases.
    expect(legends()).toHaveLength(12);
    await says(S.both, { charge: "100", need: "1.00", under: "1.22", most: "1.40" });
    expect(screen.getByTestId("beam")).toBeInTheDocument();
  });

  it("puts out the torch while the clock goes on, then stops the clock too", async () => {
    renderWithProviders(<TiredbatteryPage />);
    await scene();
    setSlider(F.play.charge, 50);
    await says(S.dark, { charge: "50", need: "1.00", most: "0.65", days: "222" });
    expect(screen.queryByTestId("beam")).not.toBeInTheDocument();
    expect(screen.queryByTestId("at-work")).not.toBeInTheDocument();
    setSlider(F.play.charge, 5);
    await says(S.none, { charge: "5", rest: "1.15", most: "0.36" });
  });

  it("lets a weak torch outlast the clock", async () => {
    renderWithProviders(<TiredbatteryPage />);
    await scene();
    setSlider(F.play.power, 0.1);
    setSlider(F.play.charge, 5);
    await says(S.light, { charge: "5", rest: "1.15" });
    expect(screen.getByTestId("beam")).toBeInTheDocument();
  });

  it("is too weak in the frost even when full, and recovers indoors", async () => {
    renderWithProviders(<TiredbatteryPage />);
    await scene();
    press(F.play.frost);
    await says(S.dark, { charge: "100", need: "1.00", most: "0.52", days: "500" });
    press(F.play.warm);
    await says(S.both, { charge: "100", need: "1.00", under: "1.22", most: "1.40" });
  });

  it("runs the charge down to where the clock stops, and starts from full again", async () => {
    renderWithProviders(<TiredbatteryPage />);
    await scene();
    press(PLAY.restart);
    // 90 % at 6 % a second; a frame or two are lost at the start.
    passSeconds(17);
    await says(S.none, { charge: "10", rest: "1.20", most: "0.49" });
    press(PLAY.restart);
    await waitFor(() => expect(sliderText(F.play.charge)).toMatch(/^(100|99)/));
  }, 60_000);

  it("lets a number be typed while it runs: the clock stands once its field is entered", async () => {
    renderWithProviders(<TiredbatteryPage />);
    await scene();
    press(PLAY.restart);
    passSeconds(1);
    const field = screen.getByRole("textbox", { name: (name) => name.startsWith(F.play.charge) });
    act(() => field.focus());
    const held = sliderText(F.play.charge);
    passSeconds(1);
    expect(sliderText(F.play.charge)).toBe(held);
  });

  it("sets up the half-used battery under 330 mW", async () => {
    renderWithProviders(<TiredbatteryPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    await says(S.both, { charge: "50", need: "0.33", under: "1.12", most: "0.65" });
  });

  it("previews the scene, no controls", async () => {
    renderWithProviders(<TiredbatteryPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

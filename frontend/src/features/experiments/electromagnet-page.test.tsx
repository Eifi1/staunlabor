/**
 * The electromagnet's page against the engine's defaults (`src/test/experiments.ts`): the scene, the chart, every equation explained; the
 * car lifted, dropped and fetched again by the switch; every sentence of the status line at a setting that gives it; the check
 * cases' "Set it up"; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { formatNumber } from "@/shared/lib/format";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { ElectromagnetPage, ElectromagnetPreview } from "./electromagnet-page";

const X = E.electromagnet;
const P = X.play;
const S = P.status;
const plain = (text: string | null | undefined) => (text ?? "").replaceAll("\u00a0", " ");
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const whole = (value: number) => formatNumber(value, 0, "en");
/** The line beside the drawing: the kit's tiles have empty status regions of their own, so it is found by its words. */
const lines = () => screen.getAllByRole("status").map((element) => plain(element.textContent));
const says = (line: string, values: Record<string, string> = {}) =>
  waitFor(() => expect(lines()).toContain(plain(fill(line, values))));
const scene = () => screen.findByRole("img", { name: X.view_scene });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
/** The car's wheels: 252 on the ground, 144 lifted. */
const wheels = () => Number(screen.getByTestId("car").querySelector("circle")?.getAttribute("cy"));
const fieldLines = () => screen.queryAllByTestId("line").length;

/** Frames by hand, each a twentieth of a second: the crane stands until they come. */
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

describe("the crane's electromagnet", () => {
  it("starts without current, the car on the ground, every equation explained", async () => {
    renderWithProviders(<ElectromagnetPage />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_pull })).toBeInTheDocument();
    // Three in the model, two in the trick, six check cases.
    expect(legends()).toHaveLength(11);
    await says(S.off);
    expect(wheels()).toBe(252);
    expect(fieldLines()).toBe(0);
  });

  it("lifts the car with the current, drops it without, and fetches it again", async () => {
    renderWithProviders(<ElectromagnetPage />);
    await scene();
    press(P.turn_on);
    await says(S.holds, { pull: whole(2216), car: whole(1200) });
    passSeconds(2);
    expect(wheels()).toBe(144);
    expect(fieldLines()).toBe(2);
    press(P.turn_off);
    passSeconds(1);
    expect(wheels()).toBe(252);
    // The magnet is still on its way down: nothing under it yet.
    expect(screen.queryByTestId("roof")).not.toBeInTheDocument();
    passSeconds(2);
    expect(screen.getByTestId("roof")).toBeInTheDocument();
    press(P.turn_on);
    passSeconds(2);
    expect(wheels()).toBe(144);
  }, 180_000);

  it("lets the car go when the gap grows, and says what current it would take", async () => {
    renderWithProviders(<ElectromagnetPage />);
    await scene();
    press(P.turn_on);
    passSeconds(2);
    setSlider(P.gap, 40);
    await says(S.weak, { pull: whole(561), car: whole(1200), least: "43.9", turns: whole(500) });
    passSeconds(3);
    expect(wheels()).toBe(252);
  }, 180_000);

  it("fills the iron with lines once there is no gap", async () => {
    renderWithProviders(<ElectromagnetPage />);
    await scene();
    press(P.turn_on);
    setSlider(P.gap, 0);
    await says(S.holds, { pull: whole(27585), car: whole(1200) });
    // Four a side.
    expect(fieldLines()).toBe(8);
  });

  it("sets up the check cases with the current on", async () => {
    renderWithProviders(<ElectromagnetPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    await says(S.holds, { pull: whole(28350), car: whole(1200) });
    expect(screen.getByRole("button", { name: P.turn_off })).toBeInTheDocument();
  });

  it("previews the car hanging, no controls", async () => {
    renderWithProviders(<ElectromagnetPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(wheels()).toBe(144);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

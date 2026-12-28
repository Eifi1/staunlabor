/**
 * The page of four propellers, four motions against the engine's defaults (`src/test/experiments.ts`): the scene, the chart and the patterns,
 * every equation explained; an order that is carried out and turned about; the buttons; a drone without a brake that tips over; the check
 * cases' "Set it up"; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { DronePage, DronePreview } from "./drone-page";

const X = E.drone;
const S = X.play.status;
const plain = (text: string | null | undefined) => (text ?? "").replaceAll("\u00a0", " ");
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The line beside the drawing: the kit's tiles have empty status regions of their own, so it is found by its words. */
const lines = () => screen.getAllByRole("status").map((element) => plain(element.textContent));
const says = (line: string, values: Record<string, string> = {}) =>
  waitFor(() => expect(lines()).toContain(plain(fill(line, values))));
const scene = () => screen.findByRole("img", { name: X.view_scene });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
/** Restart runs the clock from the start, whether it stood or ran. */
const takeOff = () => press(DEFAULT_PLAY_CONTROLS_LABELS.restart);
const setUp = async (index: number) => {
  const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
  expect(buttons).toHaveLength(6);
  act(() => fireEvent.click(buttons[index]));
};

/** Frames by hand, each a twentieth of a second: the page's clock stands until they come. */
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

describe("four propellers, four motions", () => {
  it("draws the drone, its thrusts and the four patterns, every equation explained", async () => {
    renderWithProviders(<DronePage />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_chart })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_patterns })).toBeInTheDocument();
    // Four in the model, three in how it is computed, six check cases.
    expect(legends()).toHaveLength(13);
    await says(S.ready);
  });

  it("carries out the order for a second and turns it about for another", async () => {
    renderWithProviders(<DronePage />);
    await scene();
    takeOff();
    // Four times slower than it is: the order begins after 0.8 s here and turns about after 4.8 s.
    passSeconds(2);
    await says(S.first);
    passSeconds(4);
    await says(S.second);
    passSeconds(4);
    await says(S.after);
  }, 180_000);

  it("gives each button's order alone", async () => {
    renderWithProviders(<DronePage />);
    await scene();
    press(X.play.orders.turn);
    expect(sliderText(X.play.pitch_deg)).toMatch(/^0/);
    expect(sliderText(X.play.turn_deg_s)).toMatch(/^45/);
    takeOff();
    passSeconds(2);
    await says(S.turns);
    press(X.play.orders.climb);
    await says(S.ready);
    expect(sliderText(X.play.turn_deg_s)).toMatch(/^0/);
    expect(sliderText(X.play.climb_m_s2)).toMatch(/^2/);
  }, 180_000);

  it("tips over without the controller's brake", async () => {
    renderWithProviders(<DronePage />);
    await scene();
    setSlider(X.play.brake, "0");
    takeOff();
    passSeconds(8);
    await says(S.tipped, { t: "1.7", deg: "60" });
  }, 180_000);

  it("sets up the check cases, each shown at its end", async () => {
    renderWithProviders(<DronePage />);
    await scene();
    await setUp(1);
    await says(S.still, { m: "1.7" });
    await setUp(2);
    await says(S.still, { m: "2.0" });
    await setUp(4);
    await says(S.sways, { deg: "29" });
    await setUp(0);
    await says(S.still, { m: "0.0" });
  });

  it("previews the flight, no controls", async () => {
    renderWithProviders(<DronePreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

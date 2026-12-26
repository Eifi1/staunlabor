/**
 * The ignition coil's page against the engine's defaults (`src/test/experiments.ts`): the scene, both charts and the trick's
 * drawing, every equation explained; the spark at 18 kV after 65 µs; the slow break and the coil without a step-up that give none;
 * a round of the drawing; the check cases' "Set it up"; and the preview. Frames are stepped by hand.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { IgnitionPage, IgnitionPreview } from "./ignition-page";
import { useTried } from "./tried";

const G = E.ignition;
const S = G.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** Waits until one of the page's status lines reads `text`, hard spaces and all. */
const says = (text: string) =>
  waitFor(() => expect(screen.getAllByRole("status").map((element) => element.textContent)).toContain(text));
const scene = () => screen.findByRole("img", { name: G.view_scene });
/** A tile's text: its label and its number. */
const tile = (label: string) => screen.getByText(label).closest(".\\@container")?.textContent ?? "";
/** Types a value into a slider's number field, whose name carries the unit: the break's track is logarithmic. */
const type = (label: string, unit: string, value: string) => {
  const field = screen.getByRole("textbox", { name: `${label} (${unit})` });
  fireEvent.change(field, { target: { value } });
  fireEvent.blur(field);
};

/** Plays `seconds` of the page, 50 ms a frame. */
let frames: FrameRequestCallback[] = [];
let now = 0;
function passSeconds(seconds: number) {
  for (let k = 0; k < seconds * 20; k += 1) {
    now += 50;
    const due = frames;
    frames = [];
    act(() => due.forEach((frame) => frame(now)));
  }
}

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

describe("the spark from twelve volts", () => {
  it("draws the circuit, both charts and the trick, every equation explained", async () => {
    renderWithProviders(<IgnitionPage />);
    expect(await scene()).toBeInTheDocument();
    for (const name of [G.view_filling, G.view_voltage, G.view_break]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // Five in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    await says(fill(S.spark, { us: "65", needed: "18.0\u00a0kV", peak: "26.7\u00a0kV" }));
    expect(screen.getByTestId("spark")).toBeInTheDocument();
    expect(tile(G.play.primary)).toContain("333");
    expect(tile(G.play.closing)).toContain("960");
  });

  it("fills the coil with the switch closed, then opens it", async () => {
    renderWithProviders(<IgnitionPage />);
    await scene();
    expect(screen.getByTestId("switch-open")).toBeInTheDocument();
    passSeconds(2);
    expect(screen.getByTestId("switch-closed")).toBeInTheDocument();
    expect(screen.queryByTestId("spark")).not.toBeInTheDocument();
    passSeconds(3);
    expect(screen.getByTestId("switch-open")).toBeInTheDocument();
    expect(screen.getByTestId("spark")).toBeInTheDocument();
  });

  it("gives no spark when the break takes a millisecond", async () => {
    renderWithProviders(<IgnitionPage />);
    await scene();
    type(G.play.break, "µs", "1000");
    await says(fill(S.none, { needed: "18.0\u00a0kV", peak: "4.3\u00a0kV" }));
    expect(screen.queryByTestId("spark")).not.toBeInTheDocument();
    expect(tile(G.play.reach)).toContain("1.44");
  });

  it("stays at 585 volts without a step-up", async () => {
    renderWithProviders(<IgnitionPage />);
    await scene();
    setSlider(G.play.turns, "1");
    await says(fill(S.none, { needed: "18.0\u00a0kV", peak: "585\u00a0V" }));
    expect(tile(G.play.peak)).toContain("585");
  });

  it("sets up the slowest break: 433 volts", async () => {
    renderWithProviders(<IgnitionPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[5]));
    await waitFor(() => expect(tile(G.play.peak)).toContain("433"));
  });

  it("previews the circuit, no controls", async () => {
    renderWithProviders(<IgnitionPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.getByTestId("spark")).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

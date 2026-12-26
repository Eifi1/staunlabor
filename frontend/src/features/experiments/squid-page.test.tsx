/**
 * The page on the ring with two gaps against the engine's defaults (`src/test/experiments.ts`): its drawings, every equation
 * explained; a current without a voltage at the start and the voltage four steps of a millionth of the Earth's field on; the
 * step of 1.6 µV; the field that grows by itself and stands still once the reader sets it; the check cases' "Set it up"; and the
 * preview. Frames are stepped by hand.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { SquidPage, SquidPreview } from "./squid-page";
import { useTried } from "./tried";

const F = E.squid;
const S = F.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** Waits until one of the page's status lines reads `text`, hard spaces and all. */
const says = (text: string) =>
  waitFor(() => expect(screen.getAllByRole("status").map((element) => element.textContent)).toContain(text));
const scene = () => screen.findByRole("img", { name: F.view_scene });
/** A tile's text: its label and its number. */
const tile = (label: string) => screen.getByText(label).closest(".\\@container")?.textContent ?? "";
const more = () => act(() => fireEvent.click(screen.getByRole("button", { name: F.play.more })));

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

describe("current without a voltage", () => {
  it("draws the ring, the arrows, the voltage and the trick, every equation explained", async () => {
    renderWithProviders(<SquidPage />);
    expect(await scene()).toBeInTheDocument();
    for (const name of [F.view_waves, F.view_voltage, F.view_trick]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // Five in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(13);
    await says(fill(S.none, { bias: "15.0", most: "17.9" }));
    expect(tile(F.play.quantum)).toContain("2.07");
  });

  it("has a voltage four millionths of the Earth's field on", async () => {
    renderWithProviders(<SquidPage />);
    await scene();
    for (let k = 0; k < 3; k += 1) more();
    await waitFor(() => expect(tile(F.play.voltage)).toContain("0.00"));
    more();
    await says(fill(S.volts, { volts: "5.75", bias: "15.0", most: "14.5" }));
  });

  it("changes by 1.6 µV for a millionth of the Earth's field at 20 µA", async () => {
    renderWithProviders(<SquidPage />);
    await scene();
    setSlider(F.play.field, "0.5");
    setSlider(F.play.bias, "20");
    await waitFor(() => expect(tile(F.play.step)).toContain("1.59"));
    expect(tile(F.play.voltage)).toContain("20.66");
    more();
    await waitFor(() => expect(tile(F.play.voltage)).toContain("22.25"));
  });

  it("repeats after a whole flux quantum, which a larger ring reaches sooner", async () => {
    renderWithProviders(<SquidPage />);
    await scene();
    setSlider(F.play.field, "2");
    setSlider(F.play.area, "2");
    await waitFor(() => expect(tile(F.play.quantum)).toContain("1.03"));
    expect(tile(F.play.quanta)).toContain("1.93");
  });

  it("lets the field grow by itself, and stands still where the reader sets it", async () => {
    renderWithProviders(<SquidPage />);
    await scene();
    passSeconds(4);
    expect(tile(F.play.quanta)).not.toContain("0.15");
    setSlider(F.play.field, "1");
    await waitFor(() => expect(tile(F.play.quanta)).toContain("0.48"));
    passSeconds(2);
    expect(tile(F.play.quanta)).toContain("0.48");
  });

  it("sets up half a flux quantum: 30 µV", async () => {
    renderWithProviders(<SquidPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[2]));
    await waitFor(() => expect(tile(F.play.voltage)).toContain("30.00"));
    expect(tile(F.play.frequency)).toContain("14.5");
  });

  it("previews the ring, no controls", async () => {
    renderWithProviders(<SquidPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

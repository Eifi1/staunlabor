/**
 * The electric fence's page against the engine's defaults (`src/test/experiments.ts`): the scene, both charts and the
 * trick's drawing, every equation explained; the pulse of 8 A that is over after 0.14 ms at 63 % of the line; no current
 * without a hand on the wire; 5 kV and 5 J that go over the line; more volts and less charge; the check cases' "Set it up"; and
 * the preview. Frames are stepped by hand.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { ElectricfencePage, ElectricfencePreview } from "./electricfence-page";
import { useTried } from "./tried";

const F = E.electricfence;
const S = F.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** Waits until one of the page's status lines reads `text`, hard spaces and all. */
const says = (text: string) =>
  waitFor(() => expect(screen.getAllByRole("status").map((element) => element.textContent)).toContain(text));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const scene = () => screen.findByRole("img", { name: F.view_scene });
/** A tile's text: its label and its number. */
const tile = (label: string) => screen.getByText(label).closest(".\\@container")?.textContent ?? "";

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

describe("the fence that only ticks", () => {
  it("draws the fence, both charts and the trick, every equation explained", async () => {
    renderWithProviders(<ElectricfencePage />);
    expect(await scene()).toBeInTheDocument();
    for (const name of [F.view_current, F.view_charge, F.view_trick]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // Four in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    await says(fill(S.under, { amps: "8.0", ms: "0.14", charge: "0.75", share: "63" }));
    expect(tile(F.play.touched)).toContain("4.0");
    expect(tile(F.play.given)).toContain("1.5");
  });

  it("shows the pulse at the start of each second and not in between", async () => {
    renderWithProviders(<ElectricfencePage />);
    await scene();
    expect(screen.getByTestId("pulse")).toBeInTheDocument();
    passSeconds(0.6);
    expect(screen.queryByTestId("pulse")).not.toBeInTheDocument();
    passSeconds(0.55);
    expect(screen.getByTestId("pulse")).toBeInTheDocument();
  });

  it("drives no current through whoever keeps the hand off", async () => {
    renderWithProviders(<ElectricfencePage />);
    await scene();
    expect(screen.getByTestId("hand-on")).toBeInTheDocument();
    pick(F.play.hand_off);
    await says(fill(S.away, { kv: "8.0" }));
    expect(screen.getByTestId("hand-off")).toBeInTheDocument();
  });

  it("goes over the line with 5 kV and 5 J", async () => {
    renderWithProviders(<ElectricfencePage />);
    await scene();
    setSlider(F.play.voltage, "5");
    setSlider(F.play.energy, "5");
    await says(fill(S.over, { amps: "5.0", ms: "0.60", charge: "2.00", share: "124" }));
  });

  it("halves the charge with twice the volts", async () => {
    renderWithProviders(<ElectricfencePage />);
    await scene();
    setSlider(F.play.voltage, "5");
    await waitFor(() => expect(tile(F.play.charge)).toContain("1.20"));
    setSlider(F.play.voltage, "10");
    await waitFor(() => expect(tile(F.play.charge)).toContain("0.60"));
    expect(tile(F.play.peak)).toContain("10.0");
  });

  it("sets up the full capacitor: one millicoulomb", async () => {
    renderWithProviders(<ElectricfencePage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    await waitFor(() => expect(tile(F.play.charge)).toContain("1.00"));
    expect(tile(F.play.peak)).toContain("10.0");
  });

  it("previews the fence, no controls", async () => {
    renderWithProviders(<ElectricfencePreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

/**
 * The page of the wire that remembers against the engine's defaults (`src/test/experiments.ts`): the wire, the curve and the layers, every
 * equation explained; the steps by hand and as one run; water too cold and half-way; an alloy that springs back; a small bend; the check cases'
 * "Set it up"; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { MemorywirePage, MemorywirePreview } from "./memorywire-page";

const X = E.memorywire;
const S = X.play.status;
const plain = (text: string | null | undefined) => (text ?? "").replaceAll("\u00a0", " ");
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The line beside the drawing: the kit's tiles have empty status regions of their own, so it is found by its words. */
const lines = () => screen.getAllByRole("status").map((element) => plain(element.textContent));
const says = (line: string, values: Record<string, string> = {}) =>
  waitFor(() => expect(lines()).toContain(plain(fill(line, values))));
const wire = () => screen.findByRole("img", { name: X.view_wire });
const goTo = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));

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

describe("the wire that remembers", () => {
  it("draws the wire, the curve and the layers, every equation explained, and waits with a straight wire", async () => {
    renderWithProviders(<MemorywirePage />);
    expect(await wire()).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_chart })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_cycle })).toBeInTheDocument();
    // Two in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(10);
    await says(S.upright, { bend: "20.0" });
  });

  it("bends the wire, lets it go and straightens it in the water, step by step", async () => {
    renderWithProviders(<MemorywirePage />);
    await wire();
    goTo(X.play.step.bent);
    // The straight wire stands until the first frames have passed.
    passSeconds(0.2);
    await says(S.moving_bent);
    passSeconds(2);
    await says(S.turned, { angle: "180", turned: "54" });
    goTo(X.play.step.free);
    passSeconds(2);
    await says(S.stayed, { angle: "180", freed: "165" });
    goTo(X.play.step.bath);
    passSeconds(4);
    await says(S.remembered, { bath: "60.0", freed: "165" });
  }, 60_000);

  it("runs through all steps at once and stops at the end", async () => {
    renderWithProviders(<MemorywirePage />);
    await wire();
    act(() => fireEvent.click(screen.getByRole("button", { name: PLAY.start })));
    passSeconds(6);
    await says(S.remembered, { bath: "60.0", freed: "165" });
    expect(screen.getByRole("radio", { name: X.play.step.bath })).toBeChecked();
  }, 60_000);

  it("goes only part of the way in cooler water, and none in water too cold", async () => {
    renderWithProviders(<MemorywirePage />);
    await wire();
    goTo(X.play.step.bath);
    passSeconds(6);
    setSlider(X.play.bath, "40");
    await says(S.partly, { bath: "40.0", freed: "165", left: "113", to: "49.0" });
    setSlider(X.play.bath, "30");
    await says(S.too_cold, { bath: "30.0", left: "165", from: "34.5", to: "49.0" });
  }, 60_000);

  it("tells water no warmer than the wire was from water below the alloy's range, and from water that hardly helps", async () => {
    renderWithProviders(<MemorywirePage />);
    await wire();
    goTo(X.play.step.bath);
    passSeconds(6);
    setSlider(X.play.bend, "40");
    setSlider(X.play.bath, "38");
    await says(S.not_warmer, { bath: "38.0", left: "103" });
    setSlider(X.play.bath, "30");
    await says(S.too_cold, { bath: "30.0", left: "103", from: "34.5", to: "49.0" });
    setSlider(X.play.bend, "20");
    setSlider(X.play.angle, "20");
    setSlider(X.play.bath, "35");
    await says(S.barely, { bath: "35.0", left: "11", to: "49.0" });
  }, 60_000);

  it("bends at once with the slider, and a small bend only tenses the wire", async () => {
    renderWithProviders(<MemorywirePage />);
    await wire();
    setSlider(X.play.angle, "5");
    await says(S.elastic, { angle: "5" });
  });

  it("springs back by itself where the check case sets another alloy up", async () => {
    renderWithProviders(<MemorywirePage />);
    await wire();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[5]));
    await says(S.was_straight);
    // Back to a step before is there at once.
    goTo(X.play.step.free);
    await says(S.sprang);
  });

  it("leans to and fro where the straight wire is cold", async () => {
    renderWithProviders(<MemorywirePage />);
    await wire();
    setSlider(X.play.bend, "5");
    await says(S.twinned, { bend: "5.0", twinned: "100" });
  });

  it("previews the wire, no controls", async () => {
    renderWithProviders(<MemorywirePreview paused />);
    expect(await wire()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

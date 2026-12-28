/**
 * The page on embers underfoot against the engine's defaults (`src/test/experiments.ts`): the beds and both charts, every equation
 * explained; the feet still up at the start; the step run to its end; a time and another block set by hand; the check cases' "Set it up"; and
 * the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { FirewalkPage, FirewalkPreview } from "./firewalk-page";

const X = E.firewalk;
const S = X.play.status;
const plain = (text: string | null | undefined) => (text ?? "").replaceAll("\u00a0", " ");
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The line beside the drawing: the kit's tiles have empty status regions of their own, so it is found by its words. */
const lines = () => screen.getAllByRole("status").map((element) => plain(element.textContent));
const says = (line: string, values: Record<string, string> = {}) =>
  waitFor(() => expect(lines()).toContain(plain(fill(line, values))));
const beds = () => screen.findByRole("img", { name: X.view_beds });

/** Frames by hand, each a twentieth of a second: the page's loop counts no longer step. */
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

const STEEL = { ms: "500", ember: "4.20", block: X.play.blocks.steel, other: "33.01", times: "7.9" };

describe("embers underfoot", () => {
  it("draws the beds and both charts, every equation explained, the feet still up", async () => {
    renderWithProviders(<FirewalkPage />);
    expect(await beds()).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_profile })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_heat })).toBeInTheDocument();
    // Three in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    await says(S.start, { bed: "500" });
  });

  it("runs the step to its end", async () => {
    renderWithProviders(<FirewalkPage />);
    await beds();
    act(() => fireEvent.click(screen.getByRole("button", { name: PLAY.restart })));
    // However many frames the run loses at its start, after seven seconds it has ended.
    passSeconds(7);
    await says(S.now, STEEL);
  }, 180_000);

  it("shows a moment of the step, and another block's heat", async () => {
    renderWithProviders(<FirewalkPage />);
    await beds();
    setSlider(X.play.time, "125");
    // A quarter of the time, half the heat.
    await says(S.now, { ...STEEL, ms: "125", ember: "2.10", other: "16.51" });
    setSlider(X.play.time, "500");
    act(() => fireEvent.click(screen.getByRole("radio", { name: X.play.blocks.granite })));
    await says(S.now, { ...STEEL, block: X.play.blocks.granite, other: "26.23", times: "6.2" });
  });

  it("keeps a finished step finished when it is made longer", async () => {
    renderWithProviders(<FirewalkPage />);
    await beds();
    setSlider(X.play.time, "500");
    setSlider(X.play.step_s, "0.8");
    await waitFor(() => expect(sliderText(X.play.time)).toMatch(/^800/));
  });

  it("sets up a check case's step, at its end", async () => {
    renderWithProviders(<FirewalkPage />);
    await beds();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    await says(S.now, STEEL);
  });

  it("previews the beds, no controls", async () => {
    renderWithProviders(<FirewalkPreview paused />);
    expect(await beds()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

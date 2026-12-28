/**
 * The zip's page against the engine's defaults (`src/test/experiments.ts`): the drawings, every equation explained; the slider running open and
 * shut again; the bend on which it sticks, the lowest knob, the missing tooth; the check cases' "Set it up"; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { ZipperPage, ZipperPreview } from "./zipper-page";

const X = E.zipper;
const S = X.play.status;
const plain = (text: string | null | undefined) => (text ?? "").replaceAll("\u00a0", " ");
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The line beside the drawing: the kit's tiles have empty status regions of their own, so it is found by its words. */
const lines = () => screen.getAllByRole("status").map((element) => plain(element.textContent));
const says = (line: string, values: Record<string, string>) =>
  waitFor(() => expect(lines()).toContain(plain(fill(line, values))));
const START = { opening: "2.29", needed: "1.70" };
const scene = () => screen.findByRole("img", { name: X.view_scene });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));

/** Frames by hand, each a twentieth of a second, the longest step the page's loop takes: its clock stands until they come. */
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

describe("the zip", () => {
  it("draws the zip, the bars and the chart, every equation explained", async () => {
    renderWithProviders(<ZipperPage />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_bars })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_chart })).toBeInTheDocument();
    // Two in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(10);
    await says(S.way, { ...START, hooks: "15", all: "31" });
  });

  it("runs open, and shut the next time", async () => {
    renderWithProviders(<ZipperPage />);
    await scene();
    press(PLAY.run);
    passSeconds(3);
    await says(S.open, START);
    press(PLAY.start);
    passSeconds(5);
    await says(S.closed, { all: "31" });
  }, 180_000);

  it("lets a number be typed while it runs: the slider stands once its field is entered", async () => {
    renderWithProviders(<ZipperPage />);
    await scene();
    press(PLAY.run);
    passSeconds(0.5);
    const field = screen.getByRole("textbox", { name: (name) => name.startsWith(X.play.closed) });
    act(() => field.focus());
    const held = sliderText(X.play.closed);
    passSeconds(0.5);
    expect(sliderText(X.play.closed)).toBe(held);
  });

  it("sticks on a gentle bend and cannot be moved there", async () => {
    renderWithProviders(<ZipperPage />);
    await scene();
    setSlider(X.play.bend, "30");
    await says(S.stuck, { opening: "1.59", needed: "1.70" });
    expect(screen.getByRole("button", { name: PLAY.run })).toBeDisabled();
    setSlider(X.play.bend, "21");
    // 1.703 against 1.700: with a third decimal the two numbers differ.
    await says(S.way, { opening: "1.703", needed: "1.700", hooks: "15", all: "31" });
  });

  it("lets the lowest knob through on the gentlest bend", async () => {
    renderWithProviders(<ZipperPage />);
    await scene();
    setSlider(X.play.bend, "60");
    setSlider(X.play.knob, "0.15");
    await says(S.way, { opening: "1.47", needed: "1.35", hooks: "15", all: "31" });
  });

  it("loses two knobs with a tooth", async () => {
    renderWithProviders(<ZipperPage />);
    await scene();
    act(() => fireEvent.click(screen.getByRole("radio", { name: X.play.missings.one })));
    await says(S.way, { ...START, hooks: "13", all: "29" });
  });

  it("sets up the coil's slider and goes back to the start", async () => {
    renderWithProviders(<ZipperPage />);
    await scene();
    setSlider(X.play.bend, "30");
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[2]));
    await says(S.way, { ...START, hooks: "15", all: "31" });
    expect(screen.getByRole("radio", { name: X.play.kinds.coil })).toBeChecked();
    expect(sliderText(X.play.bend)).toMatch(/^8/);
  });

  it("previews the zip, no controls", async () => {
    renderWithProviders(<ZipperPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

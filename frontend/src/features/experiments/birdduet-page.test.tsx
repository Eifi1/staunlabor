/**
 * The page of the bird that sings with two voices against the engine's defaults (`src/test/experiments.ts`): the drawing, every equation
 * explained; the status line in each of its cases; the measured birds; the slow motion by hand-made frames, stopped by a time picked; a
 * check case's "Set it up"; the sound greyed out where there is none; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { BirdduetPage, BirdduetPreview } from "./birdduet-page";

const X = E.birdduet;
const S = X.play.status;
/** Hard spaces as plain ones, on both sides. */
const plain = (text: string | null | undefined) => (text ?? "").replaceAll("\u00a0", " ");
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The page's own line among the status regions: the kit's tiles have empty ones of their own. */
const lines = () => screen.getAllByRole("status").map((element) => plain(element.textContent));
const says = (line: string, values: Record<string, string> = {}) =>
  waitFor(() => expect(lines()).toContain(plain(fill(line, values))));
const bird = () => screen.findByRole("img", { name: X.view.label });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const choose = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const moment = () => Number.parseFloat(sliderText(X.play.time) ?? "");

/** Frames by hand, each a twentieth of a second; the loop's first one only sets its clock. */
let frames: FrameRequestCallback[] = [];
let now = 0;
const pass = (count: number) => {
  for (let i = 0; i < count; i += 1) {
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

describe("the bird that sings with two voices", () => {
  it("draws the syrinx and both notes, every equation explained", async () => {
    renderWithProviders(<BirdduetPage />);
    const drawing = await bird();
    expect(plain(drawing.textContent)).toContain(X.view.windpipe);
    // Both sides sing at rest, in the middle of the syllable.
    expect(plain(drawing.textContent).split(X.view.sings)).toHaveLength(3);
    // Three in the model, two in how it is computed, five check cases.
    expect(legends()).toHaveLength(10);
    await says(S.moves, { from: "12.0", to: "3.0" });
  });

  it("tells a kept interval, one note sung twice and a measured pair", async () => {
    renderWithProviders(<BirdduetPage />);
    await bird();
    setSlider(X.play.right_glide, 5);
    await says(S.kept, { from: "12.0" });
    setSlider(X.play.right_hz, 1500);
    await says(S.same);
    press(X.play.magpie);
    await says(S.kept, { from: "2.5" });
    press(X.play.mockingbird);
    await says(S.kept, { from: "4.0" });
  });

  it("falls silent on the side that is shut", async () => {
    renderWithProviders(<BirdduetPage />);
    await bird();
    press(X.play.magpie);
    choose(X.play.open_right);
    await says(S.only_right, { from: "1,775", to: "1,775" });
    expect(plain((await bird()).textContent)).toContain(X.view.silent);
    choose(X.play.open_left);
    await says(S.only_left, { from: "1,538", to: "1,538" });
  });

  it("shares one glide between the sides", async () => {
    renderWithProviders(<BirdduetPage />);
    await bird();
    choose(X.play.way_relay);
    const glide = { high: "7.00", change: "3.75", low: "2.00" };
    await says(S.relay_both, glide);
    expect(screen.queryByRole("slider", { name: X.play.left_hz })).not.toBeInTheDocument();
    choose(X.play.open_left);
    await says(S.relay_left, glide);
    choose(X.play.open_right);
    await says(S.relay_right, glide);
  });

  it("runs at a tenth of the pace to the end, and stops where a moment is picked", { timeout: 60_000 }, async () => {
    renderWithProviders(<BirdduetPage />);
    await bird();
    expect(moment()).toBe(250);
    press(DEFAULT_PLAY_CONTROLS_LABELS.restart);
    pass(21);
    // A second of slow motion is a tenth of the bird's.
    expect(moment()).toBeCloseTo(100, 0);
    setSlider(X.play.time, 300);
    pass(5);
    expect(moment()).toBe(300);
    press(DEFAULT_PLAY_CONTROLS_LABELS.restart);
    pass(110);
    expect(moment()).toBe(500);
  });

  it("sets up the cardinal's glide", async () => {
    renderWithProviders(<BirdduetPage />);
    await bird();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(5);
    act(() => fireEvent.click(buttons[4]));
    await says(S.relay_both, { high: "7.00", change: "3.75", low: "2.00" });
    expect(moment()).toBe(0);
  });

  it("is silent, and where the browser cannot make a sound says so", async () => {
    renderWithProviders(<BirdduetPage />);
    await bird();
    const sound = screen.getByRole("switch", { name: E.play.sound });
    expect(sound).not.toBeChecked();
    expect(sound).toBeDisabled();
    expect(screen.getByRole("button", { name: X.play.listen })).toBeDisabled();
    expect(screen.getByText(E.play.no_sound)).toBeInTheDocument();
  });

  it("previews the bird, no controls", async () => {
    renderWithProviders(<BirdduetPreview paused />);
    expect(await bird()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

/**
 * The page of the string nobody plucks against the engine's defaults (`src/test/experiments.ts`): the piano, the tuning curve and the
 * trick's drawing, every equation explained; the vowels, a voice between two keys, a single key held; the song by hand-made frames, stopped,
 * run to its end and dropped by another setting; a check case's "Set it up"; the sound greyed out where there is none; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { PianoanswersPage, PianoanswersPreview } from "./pianoanswers-page";

const X = E.pianoanswers;
const S = X.play.status;
/** Hard spaces as plain ones, on both sides. */
const plain = (text: string | null | undefined) => (text ?? "").replaceAll("\u00a0", " ");
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The page's own line among the status regions: the kit's tiles have empty ones of their own. */
const lines = () => screen.getAllByRole("status").map((element) => plain(element.textContent));
const says = (line: string, values: Record<string, string>) =>
  waitFor(() => expect(lines()).toContain(plain(fill(line, values))));
const piano = () => screen.findByRole("img", { name: X.view.piano });
const shows = async (text: string) => expect(plain((await piano()).textContent)).toContain(plain(text));
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const choose = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));

const AH = {
  number: "7",
  loudest: "E4",
  db: "−2",
  string_partial: "2",
  voice_partial: "3",
  own: "A3",
  own_db: "−10",
};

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

describe("the string nobody plucks", () => {
  it("draws the piano, the curve and the trick, every equation explained, at the moment the voice stops", async () => {
    renderWithProviders(<PianoanswersPage />);
    await shows(X.view.stops);
    // The curve under the play and the trick's three.
    expect(screen.getAllByRole("img", { name: X.view.tuning })).toHaveLength(2);
    // Four in the model, one in how it is computed, one in the trick, five check cases.
    expect(legends()).toHaveLength(11);
    await says(S.other, AH);
  });

  it("wakes another string with another vowel, and hardly any between two keys", async () => {
    renderWithProviders(<PianoanswersPage />);
    await piano();
    choose(X.play.voice_i);
    await says(S.own, { number: "5", loudest: "A3", db: "0" });
    choose(X.play.voice_u);
    await says(S.other, { ...AH, loudest: "A4", db: "6", string_partial: "1", voice_partial: "2", own_db: "0" });
    choose(X.play.voice_whistle);
    setSlider(X.play.cents, 50);
    await says(S.none, { least: "−20", loudest: "A♯3", db: "−32" });
  });

  it("frees a single string by its key, which answers or stays almost still", async () => {
    renderWithProviders(<PianoanswersPage />);
    await piano();
    expect(screen.queryByRole("slider", { name: X.play.held })).not.toBeInTheDocument();
    choose(X.play.free_one);
    setSlider(X.play.held, 44);
    await says(S.one_answers, { loudest: "E4", db: "−2", string_partial: "2", voice_partial: "3" });
    setSlider(X.play.held, 65);
    await says(S.one_silent, { loudest: "C♯6", db: "−38", string_partial: "1", voice_partial: "5", gap: "13.7" });
    // The voice's 16th partial meets E6 exactly and is too weak: not the gap's fault.
    choose(X.play.voice_i);
    setSlider(X.play.key, 20);
    setSlider(X.play.held, 68);
    setSlider(X.play.ring_s, 0.3);
    await says(S.one_weak, { loudest: "E6", db: "−21", string_partial: "1", voice_partial: "16" });
  });

  it("sings, falls silent and lets the strings sound on, and can be stopped", { timeout: 60_000 }, async () => {
    renderWithProviders(<PianoanswersPage />);
    await piano();
    press(X.play.sing);
    pass(21);
    await shows(fill(X.view.sings, { seconds: "1.0" }));
    pass(30);
    await shows(fill(X.view.silent, { seconds: "0.5" }));
    press(X.play.stop);
    await shows(X.view.stops);
    expect(screen.getByRole("button", { name: X.play.sing })).toBeInTheDocument();
  });

  it("ends when the last string has left the picture, and another setting shows the start again", async () => {
    renderWithProviders(<PianoanswersPage />);
    await piano();
    setSlider(X.play.sing_s, 0.5);
    setSlider(X.play.ring_s, 0.3);
    press(X.play.sing);
    // Half a second of song, then a second at the least: the loudest string takes 0.73 s to leave the picture.
    pass(36);
    expect(screen.getByRole("button", { name: X.play.sing })).toBeInTheDocument();
    setSlider(X.play.cents, 1);
    await shows(X.view.stops);
  });

  it("sets up Helmholtz's twelfth", async () => {
    renderWithProviders(<PianoanswersPage />);
    await piano();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(5);
    act(() => fireEvent.click(buttons[1]));
    await says(S.one_answers, { loudest: "C4", db: "5", string_partial: "1", voice_partial: "3" });
    expect(sliderText(X.play.key)).toMatch(/^21\b/);
    expect(screen.getByRole("radio", { name: X.play.voice_i })).toBeChecked();
  });

  it("is silent, and where the browser cannot make a sound says so", async () => {
    renderWithProviders(<PianoanswersPage />);
    await piano();
    const sound = screen.getByRole("switch", { name: E.play.sound });
    expect(sound).not.toBeChecked();
    expect(sound).toBeDisabled();
    expect(screen.getByText(E.play.no_sound)).toBeInTheDocument();
  });

  it("previews the piano, no controls", async () => {
    renderWithProviders(<PianoanswersPreview paused />);
    expect(await piano()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

/**
 * The page of what can be left out against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the three drawings, every equation explained; the soft tone
 * hidden 3.7 dB under the curve, heard once the pitches are swapped; a tone too soft even
 * alone; the low chord without 12 of its 30 partials, the high one with all; the sound off
 * until asked; the check cases' "Set it up"; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { MaskingPage, MaskingPreview } from "./masking-page";

const T = E.masking;
const S = T.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The line under the sliders: what is hidden, and by how much. */
const says = (line: string, values: Record<string, string> = {}) =>
  waitFor(() =>
    expect(screen.getAllByRole("status").map((element) => element.textContent)).toContain(fill(line, values)),
  );
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const scene = () => screen.findByRole("img", { name: T.view_spectrum });

beforeEach(() => {
  mockExperiments();
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: query === "(prefers-reduced-motion: reduce)",
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  }));
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("what can be left out", () => {
  it("draws the tones, the bits and the trick, every equation explained, the soft tone hidden at first", async () => {
    renderWithProviders(<MaskingPage />);
    await scene();
    expect(screen.getByRole("img", { name: T.view_bits })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: T.view_trick })).toBeInTheDocument();
    // Six in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(13);
    await says(S.masked, { x: "B", y: "A", under: "3.7" });
    expect(screen.getByRole("switch")).not.toBeChecked();
  });

  it("hears the soft tone again once the two have swapped their pitches", async () => {
    renderWithProviders(<MaskingPage />);
    await scene();
    press(T.play.swap);
    await says(S.both);
    expect(sliderText(T.play.a_hz)).toMatch(/^1,?200\b/);
    expect(sliderText(T.play.b_hz)).toMatch(/^1,?000\b/);
    press(T.play.swap);
    await says(S.masked, { x: "B", y: "A", under: "3.7" });
  });

  it("names the tone that is too soft even alone, and both", async () => {
    renderWithProviders(<MaskingPage />);
    await scene();
    setSlider(T.play.b_db, "0");
    setSlider(T.play.b_hz, "100");
    await says(S.quiet, { x: "B" });
    setSlider(T.play.a_db, "0");
    await says(S.silent);
  });

  it("leaves 12 of the low chord's 30 partials out, and none two octaves higher", async () => {
    renderWithProviders(<MaskingPage />);
    await scene();
    pick(T.play.kinds.chord);
    await says(`${S.chord_lost} ${S.chord_bits}`, { n: "12", all: "30", bits: "3" });
    press(T.play.high);
    await says(`${S.chord_all} ${S.chord_bits}`, { all: "30", bits: "5" });
    press(T.play.low);
    await says(`${S.chord_lost} ${S.chord_bits}`, { n: "12", all: "30", bits: "3" });
    setSlider(T.play.chord_db, "0");
    await says(S.chord_silent);
  });

  it("keeps the two tones when a check case sets one up from the chord", async () => {
    renderWithProviders(<MaskingPage />);
    await scene();
    pick(T.play.kinds.chord);
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[2]));
    await waitFor(() => expect(sliderText(T.play.b_hz)).toMatch(/^2,?000\b/));
    // 50 dB against the 36.7 the loud tone leaves an octave above.
    await says(S.both);
  });

  it("previews the soft tone beside the loud one, no controls", async () => {
    renderWithProviders(<MaskingPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

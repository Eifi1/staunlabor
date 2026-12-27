/**
 * The page of hearing with 20 wires against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the
 * three drawings, every equation explained; the tune lost in one channel of four and back in steps with 20 or 32; the vowels
 * told apart by four channels, by one not at all, and mistaken at an unlucky pitch; the sound off until asked; the check
 * cases' "Set it up"; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { ImplantPage, ImplantPreview } from "./implant-page";

const T = E.implant;
const P = T.play;
const S = P.status;
/** A text of the catalogue with its placeholders filled. */
const filled = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [name, value]) => text.replaceAll(`{{${name}}}`, value), line);
const says = (line: string, values: Record<string, string> = {}) =>
  waitFor(() =>
    expect(screen.getAllByRole("status").map((element) => element.textContent)).toContain(filled(line, values)),
  );
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const scene = () => screen.findByRole("img", { name: T.view_channels });
const take = (channels: string) => filled(P.take, { channels });

/** Types a pitch into the number beside its slider: the sliders' tracks are logarithmic. */
const type = (label: string, value: string) => {
  const box = screen.getByRole("textbox", { name: `${label} (Hz)` });
  act(() => {
    fireEvent.change(box, { target: { value } });
    fireEvent.blur(box);
  });
};

// Reduced motion: the mark stands still until a test starts it.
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

describe("hearing with 20 wires", () => {
  it("draws the channels, one moment and the trick, every equation explained, the melody gone", async () => {
    renderWithProviders(<ImplantPage />);
    await scene();
    expect(screen.getByRole("img", { name: T.view_levels })).toBeInTheDocument();
    expect(await screen.findByRole("img", { name: T.view_trick })).toBeInTheDocument();
    // Three in the model, one in how it is computed, six check cases.
    await waitFor(() => expect(legends()).toHaveLength(10));
    await says(S.tune_none);
    expect(screen.getByRole("switch")).not.toBeChecked();
  });

  it("brings five of the seven steps back with 20 channels, and loses them again with four", async () => {
    renderWithProviders(<ImplantPage />);
    await scene();
    press(take("20"));
    await says(S.tune_some, { kept: "5", changes: "7" });
    expect(sliderText(P.channels)).toMatch(/^20\b/);
    press(take("4"));
    await says(S.tune_none);
  });

  it("keeps every step at a lucky pitch with 32 channels", async () => {
    renderWithProviders(<ImplantPage />);
    await scene();
    setSlider(P.channels, "32");
    type(P.note_hz, "758");
    await says(S.tune_all, { changes: "7" });
  });

  it("tells the vowels apart with four channels, not with one, and mistakes some at an unlucky pitch", async () => {
    renderWithProviders(<ImplantPage />);
    await scene();
    pick(P.sounds.vowels);
    await says(S.vowels_all);
    expect(screen.getByText(filled(T.view.vowel, { vowel: "a" }))).toBeInTheDocument();
    type(P.voice_hz, "206");
    await says(S.vowels_some, { right: "3" });
    setSlider(P.channels, "1");
    await says(S.vowels_one);
  });

  it("sets up the check cases: the tune through 20 channels, the vowels through four", async () => {
    renderWithProviders(<ImplantPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    await says(S.tune_some, { kept: "5", changes: "7" });
    act(() => fireEvent.click(buttons[5]));
    await says(S.vowels_all);
    expect(screen.getByRole("radio", { name: P.sounds.vowels })).toBeChecked();
  });

  it("previews the channels, no controls", async () => {
    renderWithProviders(<ImplantPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

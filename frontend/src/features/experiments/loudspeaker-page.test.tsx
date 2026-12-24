/**
 * The page of the coil that sings against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; a tone below, at and above the resonance; the
 * wall, a small box, the box without a hump; too much voltage; the check cases' "Set it up"; and the preview.
 *
 * Read for a reader who asked for reduced motion, so the drawing stands still.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { LoudspeakerPage, LoudspeakerPreview } from "./loudspeaker-page";

const X = E.loudspeaker;
const S = X.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent)
    .join(" ");
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
/** Types `value` into a slider's number: the tracks of tone, box and voltage are logarithmic. */
const typeIn = (name: string, unit: string, value: string) => {
  const box = screen.getByRole("textbox", { name: `${name} (${unit})` });
  act(() => fireEvent.change(box, { target: { value } }));
  act(() => fireEvent.blur(box));
};
const scene = () => screen.findByRole("img", { name: X.view_scene });

beforeEach(() => {
  mockExperiments();
  // jsdom has no matchMedia; here it answers as a reader's browser who asked for reduced motion.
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

describe("the coil that sings", () => {
  it("draws the loudspeaker, its response and the trick, every equation explained", async () => {
    renderWithProviders(<LoudspeakerPage />);
    await scene();
    for (const name of [X.view_chart, X.view_trick]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Five in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    expect(status()).toContain(fill(S.below, { hz: "50", resonance: "61", db: "84.1", middle: "87.5" }));
  });

  it("is quiet below the resonance, takes the least current at it, and is level above", async () => {
    renderWithProviders(<LoudspeakerPage />);
    await scene();
    press(X.play.to_resonance);
    expect(status()).toContain(fill(S.meets, { hz: "61", back: "2.23", volts: "2.83", amps: "0.10", db: "86.5" }));
    expect(screen.getByRole("button", { name: X.play.to_resonance })).toBeDisabled();
    typeIn(X.play.tone, "Hz", "200");
    expect(status()).toContain(fill(S.above, { hz: "200", resonance: "61", db: "87.8", middle: "87.5" }));
  });

  it("moves the resonance with the box, and finds the one without a hump", async () => {
    renderWithProviders(<LoudspeakerPage />);
    await scene();
    typeIn(X.play.volume, "L", "5");
    expect(status()).toContain(fill(S.below, { hz: "50", resonance: "106", db: "76.1", middle: "87.5" }));
    press(X.play.to_flat);
    expect(sliderText(X.play.volume)).toMatch(/^44\b/);
    expect(status()).toContain(fill(S.meets, { hz: "50", back: "2.22", volts: "2.83", amps: "0.10", db: "84.7" }));
    expect(screen.getByText(X.play.no_hump)).toBeInTheDocument();
    pick(X.play.mounts.wall);
    expect(status()).toContain("36 Hz");
    expect(screen.getByText(X.scene.wall)).toBeInTheDocument();
  });

  it("booms in the hump below a small box's resonance, and does not say that the spring holds back", async () => {
    renderWithProviders(<LoudspeakerPage />);
    await scene();
    typeIn(X.play.volume, "L", "5");
    typeIn(X.play.tone, "Hz", "100");
    expect(status()).toContain(fill(S.hump, { hz: "100", resonance: "106", db: "90.6", middle: "87.5" }));
  });

  it("has no such box for a weak magnet, and says when the coil would strike", async () => {
    renderWithProviders(<LoudspeakerPage />);
    await scene();
    typeIn(X.play.magnet, "%", "40");
    expect(screen.getByRole("button", { name: X.play.to_flat })).toBeDisabled();
    expect(screen.getByText(X.play.no_box)).toBeInTheDocument();
    typeIn(X.play.magnet, "%", "100");
    typeIn(X.play.volts, "V", "20");
    expect(status()).toContain(fill(S.strikes, { mm: "13.4", limit: "10" }));
  });

  it("sets up the peak of the resistance, in the wall", async () => {
    renderWithProviders(<LoudspeakerPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    expect(status()).toContain(fill(S.meets, { hz: "36", back: "2.23", volts: "2.83", amps: "0.10", db: "81.8" }));
    expect(screen.getByRole("radio", { name: X.play.mounts.wall })).toBeChecked();
  });

  it("previews the gliding tone, no controls", async () => {
    renderWithProviders(<LoudspeakerPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

/**
 * The page of the hole that shortens the flute against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; fingers lifted and laid back, also on the drawing;
 * blown harder; drilled narrow and in tune; the scale played; the check cases' "Set it up"; and the preview.
 *
 * Read for a reader who asked for reduced motion; the scale runs on faked frames.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, within } from "@testing-library/react";
import { E, legends, mockExperiments, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { FluteholesPage, FluteholesPreview } from "./fluteholes-page";

const X = E.fluteholes;
const S = X.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent)
    .join(" ");
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
/** A choice of a toggle group: its options are radios. */
const pick = (group: string, name: string) =>
  act(() => fireEvent.click(within(screen.getByRole("radiogroup", { name: group })).getByRole("radio", { name })));
const finger = (n: number) => fill(X.play.finger, { n: String(n) });
/** Types `value` into a slider's number. */
const typeIn = (name: string, unit: string, value: string) => {
  const box = screen.getByRole("textbox", { name: `${name} (${unit})` });
  act(() => fireEvent.change(box, { target: { value } }));
  act(() => fireEvent.blur(box));
};
const scene = () => screen.findByRole("img", { name: X.view_flute });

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

describe("the hole that shortens the flute", () => {
  it("draws the flute, its scale and the trick's curves, every equation explained", async () => {
    renderWithProviders(<FluteholesPage />);
    await scene();
    for (const name of [X.view_scale, X.view_beyond]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Three in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    expect(status()).toContain(fill(S.whole, { note: "G4", hz: "392" }));
  });

  it("sounds higher with a finger lifted, and lower again with fingers beyond the open hole", async () => {
    renderWithProviders(<FluteholesPage />);
    await scene();
    press(finger(6));
    expect(screen.getByRole("button", { name: finger(6) })).toHaveAttribute("aria-pressed", "false");
    expect(status()).toContain(fill(S.beyond, { note: "A4", hz: "442", mm: "28", hole: "6" }));
    press(finger(5));
    press(finger(4));
    expect(status()).toContain(fill(S.beyond, { note: "C5", hz: "527", mm: "21", hole: "4" }));
    press(finger(5));
    press(finger(6));
    expect(status()).toContain(fill(S.fork, { cents: "90" }));
    pick(X.play.blow, X.play.blow_high);
    expect(status()).toContain(fill(S.fork, { cents: "239" }));
  });

  it("takes a finger off the hole one presses in the drawing", async () => {
    renderWithProviders(<FluteholesPage />);
    const drawing = await scene();
    const holes = drawing.querySelectorAll("[data-closed]");
    expect(holes).toHaveLength(6);
    act(() => fireEvent.click(holes[5]));
    expect(status()).toContain(fill(S.beyond, { note: "A4", hz: "442", mm: "28", hole: "6" }));
  });

  it("gives the octave of the whole tube when blown harder", async () => {
    renderWithProviders(<FluteholesPage />);
    await scene();
    pick(X.play.blow, X.play.blow_high);
    expect(status()).toContain(fill(S.octave, { note: "G5", hz: "784" }));
    press(finger(6));
    expect(status()).toContain(fill(S.flat, { note: "A5", hz: "873", cents: "21" }));
  });

  it("drills narrow holes, puts them where they belong and goes back to the first flute", async () => {
    renderWithProviders(<FluteholesPage />);
    await scene();
    typeIn(X.play.width, "mm", "5");
    press(finger(6));
    press(finger(5));
    press(finger(4));
    expect(status()).toContain(fill(S.beyond, { note: "B4", hz: "498", mm: "40", hole: "4" }));
    press(X.play.tune);
    // Hole 6 nearer to the mouth: its tone is right again.
    pick(X.play.drill, "6");
    expect(sliderText(X.play.place)).toMatch(/^281\b/);
    press(X.play.again);
    expect(sliderText(X.play.place)).toMatch(/^305\b/);
    expect(status()).toContain(fill(S.whole, { note: "G4", hz: "392" }));
  });

  it("sets up the cross-fingering of the check case", async () => {
    renderWithProviders(<FluteholesPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[5]));
    expect(status()).toContain(fill(S.flat, { note: "A5", hz: "904", cents: "176" }));
    act(() => fireEvent.click(buttons[2]));
    expect(status()).toContain(fill(S.beyond, { note: "F♯5", hz: "735", mm: "23", hole: "1" }));
  });

  it("plays the scale once, a hole more every 0.8 s, and leaves all fingers lifted", async () => {
    let frames: FrameRequestCallback[] = [];
    let now = 0;
    vi.stubGlobal("requestAnimationFrame", (frame: FrameRequestCallback) => frames.push(frame));
    vi.stubGlobal("cancelAnimationFrame", () => {
      frames = [];
    });
    const run = (seconds: number) => {
      for (const end = now + 1000 * seconds; now < end;) {
        now += 50;
        const due = frames;
        frames = [];
        act(() => due.forEach((frame) => frame(now)));
      }
    };
    renderWithProviders(<FluteholesPage />);
    await scene();
    press("Start");
    run(1.2);
    expect(status()).toContain(fill(S.beyond, { note: "A4", hz: "442", mm: "28", hole: "6" }));
    run(6);
    expect(status()).toContain(fill(S.beyond, { note: "F♯5", hz: "735", mm: "23", hole: "1" }));
    expect(screen.getByRole("button", { name: "Start" })).toBeInTheDocument();
  });

  it("previews the scale, no controls", async () => {
    renderWithProviders(<FluteholesPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

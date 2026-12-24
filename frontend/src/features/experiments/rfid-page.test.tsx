/**
 * The page of the card without a battery against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the drawings and every equation explained; the card
 * silent 15 cm off, lit at 4 and still at 8.5; without its capacitor silent at 5; edge-on and
 * too steep; more current; the card gliding in and stopped by the reader's hand; the check
 * cases' "Set it up"; and the preview.
 *
 * Read for a reader who asked for reduced motion, so the page waits for a press; frames are
 * stepped by hand.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { RfidPage, RfidPreview } from "./rfid-page";

const R = E.rfid;
const S = R.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The line beside the drawing, among whatever else the page announces. */
const statuses = () => screen.getAllByRole("status").map((element) => element.textContent);
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const scene = () => screen.findByRole("img", { name: R.view_scene });

/** Steps the browser's frames by hand: `run(n)` plays `n` frames of a twentieth of a second. */
function frames() {
  let next: FrameRequestCallback | null = null;
  let now = 1000;
  vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => {
    next = callback;
    return 1;
  });
  vi.stubGlobal("cancelAnimationFrame", () => {
    next = null;
  });
  return (n: number) => {
    for (let i = 0; i < n; i += 1) {
      act(() => {
        const callback = next;
        next = null;
        now += 50;
        callback?.(now);
      });
    }
  };
}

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

describe("the card without a battery", () => {
  it("draws the card, the field, the answer and the trick, every equation explained, the card silent", async () => {
    renderWithProviders(<RfidPage />);
    await scene();
    for (const name of [R.view_chart, R.view_answer, R.view_trick]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // Four in the model, one in the trick, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    expect(statuses()).toContain(fill(S.silent, { reach: "8.5" }));
    expect(screen.getByText(R.answer.silent)).toBeInTheDocument();
    expect(document.body.textContent).not.toMatch(/experiments\.[a-z]/);
  });

  it("wakes at 4 cm and still runs at 8.5, without its capacitor only to 4.8", async () => {
    renderWithProviders(<RfidPage />);
    await scene();
    setSlider(R.play.distance, 4);
    expect(statuses()).toContain(fill(S.awake, { reach: "8.5" }));
    expect(screen.getByText(R.answer.switch)).toBeInTheDocument();
    expect(screen.getByText(fill(R.answer.voltage, { n: "100" }))).toBeInTheDocument();
    setSlider(R.play.distance, 8.5);
    expect(statuses()).toContain(fill(S.awake, { reach: "8.5" }));
    pick(R.play.circuits.bare);
    expect(statuses()).toContain(fill(S.silent, { reach: "4.8" }));
  });

  it("reaches 19.1 cm with eight times the current, less when tilted, and nothing edge-on", async () => {
    renderWithProviders(<RfidPage />);
    await scene();
    setSlider(R.play.tilt, 60);
    expect(statuses()).toContain(fill(S.silent, { reach: "6.0" }));
    setSlider(R.play.tilt, 85);
    expect(statuses()).toContain(S.never);
    setSlider(R.play.tilt, 90);
    expect(statuses()).toContain(S.edge);
    expect(screen.getByText(R.play.no_field)).toBeInTheDocument();
    setSlider(R.play.tilt, 0);
    setSlider(R.play.amp_turns, 3.2);
    expect(statuses()).toContain(fill(S.awake, { reach: "19.1" }));
    expect(screen.queryByText(R.play.over)).not.toBeInTheDocument();
    setSlider(R.play.distance, 0);
    expect(screen.getByText(R.play.over)).toBeInTheDocument();
  });

  it("glides in until the chip comes on, and stays where the reader's hand puts it", async () => {
    const run = frames();
    renderWithProviders(<RfidPage />);
    await scene();
    press(PLAY.start);
    // The first frame only sets the clock; then 4 cm a second.
    run(41);
    expect(statuses()).toContain(fill(S.awake, { reach: "8.5" }));
    setSlider(R.play.distance, 12);
    run(20);
    expect(sliderText(R.play.distance)).toMatch(/^12\.0\b/);
    expect(statuses()).toContain(fill(S.silent, { reach: "8.5" }));
  });

  it("sets up the check of the answer: the page's card 4 cm off", async () => {
    renderWithProviders(<RfidPage />);
    await scene();
    const cases = screen.getAllByRole("button", { name: new RegExp(E.checks.set_up) });
    expect(cases).toHaveLength(6);
    act(() => fireEvent.click(cases[0]));
    expect(sliderText(R.play.loop)).toMatch(/^10\.0\b/);
    act(() => fireEvent.click(cases[5]));
    expect(sliderText(R.play.distance)).toMatch(/^4\.0\b/);
    expect(sliderText(R.play.loop)).toMatch(/^5\.0\b/);
    expect(statuses()).toContain(fill(S.awake, { reach: "8.5" }));
  });

  it("previews the card before its reader, no controls", async () => {
    renderWithProviders(<RfidPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

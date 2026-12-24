/**
 * The page of the floating train against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings and every equation explained; the car running up from
 * rest until it floats, held and started again; a speed that is set; a car too heavy to float; the
 * check cases' "Set it up"; and the preview.
 *
 * Read for a reader who asked for reduced motion, so a speed that is set does not start the
 * picture; frames are stepped by hand.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { MaglevPage, MaglevPreview } from "./maglev-page";

const T = E.maglev;
const S = T.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The line beside the drawing, among whatever else the page announces. */
const statuses = () => screen.getAllByRole("status").map((element) => element.textContent);
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const scene = () => screen.findByRole("img", { name: T.view_scene });
/** Types a speed into the slider's number box: a logarithmic track's own place is the kit's affair. */
const drive = (value: string) => {
  const box = screen.getByRole("textbox", { name: `${T.play.speed} (km/h)` });
  act(() => fireEvent.change(box, { target: { value } }));
  act(() => fireEvent.blur(box));
};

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

describe("the train that floats on current", () => {
  it("draws the car, the forces and the three speeds, every equation explained, at rest", async () => {
    renderWithProviders(<MaglevPage />);
    await scene();
    for (const name of [T.view_chart, T.view_trick]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // Five in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(13);
    expect(statuses()).toContain(S.still);
    expect(document.body.textContent).not.toMatch(/experiments\.[a-z]/);
  });

  it("runs up from rest, lifts off, is held, and starts again from rest", async () => {
    const run = frames();
    renderWithProviders(<MaglevPage />);
    await scene();
    press(PLAY.start);
    // The first frame only sets the clock; half a km/h after a second, then twice as fast every 1.2 s.
    run(41);
    expect(statuses().some((line) => line?.startsWith("The car is rolling."))).toBe(true);
    run(400);
    const floats = fill(S.floats, { gap: "5.6", drag: "2.8" });
    expect(statuses()).toContain(floats);
    expect(sliderText(T.play.speed)).toMatch(/^500\b/);
    press(PLAY.pause);
    run(5);
    expect(statuses()).toContain(floats);
    press(PLAY.restart);
    expect(statuses()).toContain(S.still);
  }, 180_000);

  it("keeps a speed that is set, rolling at 3 km/h and floating at 10", async () => {
    renderWithProviders(<MaglevPage />);
    await scene();
    drive("3");
    expect(statuses()).toContain(fill(S.rolls, { wheels: "21", liftoff: "3.8" }));
    drive("10");
    expect(statuses()).toContain(fill(S.floats, { gap: "5.1", drag: "140.5" }));
    drive("0");
    expect(statuses()).toContain(S.still);
  });

  it("leaves a car of 80 tonnes on its wheels, and one on magnets with a short wave", async () => {
    renderWithProviders(<MaglevPage />);
    await scene();
    setSlider(T.play.mass, 80);
    expect(statuses()).toContain(fill(S.never, { most: "76.4", mass: "80" }));
    expect(screen.getByText(T.play.too_heavy)).toBeInTheDocument();
    setSlider(T.play.mass, 40);
    setSlider(T.play.wave, 20);
    expect(statuses()).toContain(fill(S.never, { most: "24.6", mass: "40" }));
  });

  it("sets up the check of the height: the page's car at full speed", async () => {
    renderWithProviders(<MaglevPage />);
    await scene();
    const cases = screen.getAllByRole("button", { name: new RegExp(E.checks.set_up) });
    expect(cases).toHaveLength(6);
    act(() => fireEvent.click(cases[5]));
    expect(sliderText(T.play.speed)).toMatch(/^500\b/);
    expect(statuses()).toContain(fill(S.floats, { gap: "5.6", drag: "2.8" }));
    act(() => fireEvent.click(cases[2]));
    expect(sliderText(T.play.mass)).toMatch(/^100\b/);
    expect(statuses()).toContain(fill(S.never, { most: "76.4", mass: "100" }));
  });

  it("previews the car running up, no controls", async () => {
    renderWithProviders(<MaglevPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

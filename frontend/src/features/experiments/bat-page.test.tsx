/**
 * The page of seeing with the ears against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the drawings and every equation explained; the line
 * that says what the last call told, too far, near and close by; a hunt run to its catch and
 * one that flies past; the sliders; the check cases' "Set it up"; and the preview.
 *
 * Read for a reader who asked for reduced motion; the bat then waits for Start. Frames are
 * stepped by hand where the hunt has to run.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { BatPage, BatPreview } from "./bat-page";
import { chase, figures, type Hunt } from "./simulate/bat";

const X = E.bat;
const START: Hunt = { distance_m: 4, speed_ms: 5, pitch_khz: 45, prey_mm: 10, level_db: 120 };
const fill = (line: string, words: Record<string, string>) =>
  Object.entries(words).reduce((s, [k, v]) => s.replaceAll(`{{${k}}}`, v), line);
/** The line the page has for the bat at the start of this hunt. */
const said = (key: "quiet" | "close" | "buzz", change: Partial<Hunt> = {}) => {
  const hunt = { ...START, ...change };
  const f = figures(hunt);
  return fill(X.play.status[key], {
    distance: hunt.distance_m.toFixed(2),
    range: f.range_m.toFixed(1),
    delay: f.delay_ms.toFixed(1),
    rate: f.rate_hz.toFixed(0),
  });
};
const status = () => screen.getAllByRole("status").map((e) => e.textContent);
const told = (line: string) => waitFor(() => expect(status()).toContain(line));
const drawing = () => screen.findByRole("img", { name: X.view_hunt });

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
  vi.restoreAllMocks();
});

describe("seeing with the ears", () => {
  it("opens out of hearing, and explains every equation", async () => {
    renderWithProviders(<BatPage />);
    const scene = await drawing();
    for (const name of [X.view_rate, X.view_pitch]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Four in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    // A key no catalogue has would stand on the page as its own name.
    expect(document.body.textContent).not.toMatch(/experiments\.[a-z]/);
    expect(scene.querySelector("[data-metres]")?.textContent).toBe("4.00 m");
    await told(said("quiet"));
  });

  it("says what the echo tells, near and at the last", async () => {
    renderWithProviders(<BatPage />);
    await drawing();
    setSlider(X.play.distance, 2.5);
    await told(said("close", { distance_m: 2.5 }));
    // Louder, and it is heard from farther; a smaller insect, and it is lost again.
    setSlider(X.play.distance, 4);
    setSlider(X.play.level, 140);
    await told(said("close", { level_db: 140 }));
    setSlider(X.play.prey, 2);
    await told(said("quiet", { level_db: 140, prey_mm: 2 }));
  });

  it("flies, calls faster and faster, and catches the insect", async () => {
    const run = frames();
    renderWithProviders(<BatPage />);
    const scene = await drawing();
    // Ten times slower than life: 0.78 s of the hunt in under eight on the screen.
    act(() => fireEvent.click(screen.getByText(fill(X.play.speed_of, { n: "10" }))));
    act(() => fireEvent.click(screen.getByRole("button", { name: "Start" })));
    run(3);
    expect(scene.querySelector("[data-call], [data-echo]")).not.toBeNull();
    run(147);
    expect(status().join(" ")).toContain(X.play.status.buzz.split("{{distance}}")[1].split("{{rate}}")[0]);
    run(20);
    const hunt = chase(START);
    await told(fill(X.play.status.caught, { calls: String(hunt.calls.length), time: hunt.end_s.toFixed(2) }));
    // Restart puts the bat back.
    act(() => fireEvent.click(screen.getByRole("button", { name: "Start again" })));
    await told(said("quiet"));
  });

  it("flies past an insect it never hears", async () => {
    const run = frames();
    renderWithProviders(<BatPage />);
    await drawing();
    for (const [name, value] of [
      [X.play.pitch, 120],
      [X.play.prey, 2],
      [X.play.level, 100],
      [X.play.approach, 10],
      [X.play.distance, 2],
    ] as const) {
      setSlider(name, value);
    }
    act(() => fireEvent.click(screen.getByText(fill(X.play.speed_of, { n: "10" }))));
    act(() => fireEvent.click(screen.getByRole("button", { name: "Start" })));
    run(60);
    await told(X.play.status.missed);
  });

  it("sets up the horseshoe bat's call and the last metre", async () => {
    renderWithProviders(<BatPage />);
    await drawing();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    await told(said("close", { distance_m: 0.85, speed_ms: 1 }));
    act(() => fireEvent.click(buttons[3]));
    await told(said("close", { distance_m: 2, speed_ms: 3.8, pitch_khz: 28.5 }));
  });

  it("previews the hunt alone, no controls", async () => {
    renderWithProviders(<BatPreview paused />);
    expect(await screen.findByLabelText(X.view_hunt)).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

/**
 * The page of the shot that brings the ball back against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; the low stroke that comes back 139 cm, the same
 * one at half the speed that runs on; the high one to the cushion; one too soft to arrive; the shot running on faked
 * frames; the check cases' "Set it up"; and the preview.
 *
 * Read for a reader who asked for reduced motion, for whom a stroke goes straight to its end, but for the one test
 * that lets the balls run.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { CueballPage, CueballPreview } from "./cueball-page";

const X = E.cueball;
const S = X.play.status;
const cm = (line: string, value: string) => line.replace("{{cm}}", value);
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent)
    .join(" ");
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
/** Types `value` into a slider's number. */
const typeIn = (name: string, value: string) => {
  const box = screen.getByRole("textbox", { name });
  act(() => fireEvent.change(box, { target: { value } }));
  act(() => fireEvent.blur(box));
};
const scene = () => screen.findByRole("img", { name: X.view_scene });
/** jsdom has no matchMedia; here it answers as the browser of a reader who did or did not ask for reduced motion. */
const motion = (reduced: boolean) =>
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: reduced && query === "(prefers-reduced-motion: reduce)",
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  }));

beforeEach(() => {
  mockExperiments();
  motion(true);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("the shot that brings the ball back", () => {
  it("draws the shot, the two speeds and the trick, every equation explained, and waits for the stroke", async () => {
    renderWithProviders(<CueballPage />);
    await scene();
    for (const name of [X.view_chart, X.view_trick]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Five in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    expect(status()).toContain(cm(S.ready, "60"));
    expect(screen.getByText(X.play.not_yet)).toBeInTheDocument();
  });

  it("comes back 139 cm, and at half the speed runs on 19 cm", async () => {
    renderWithProviders(<CueballPage />);
    await scene();
    press(X.play.shoot);
    expect(status()).toContain(cm(S.back, "139"));
    typeIn(`${X.play.speed} (m/s)`, "1.5");
    expect(status()).toContain(cm(S.ready, "60"));
    press(X.play.shoot);
    expect(status()).toContain(cm(S.ahead, "19"));
  });

  it("struck high runs on to the cushion, and struck softly never arrives", async () => {
    renderWithProviders(<CueballPage />);
    await scene();
    pick(X.play.high);
    expect(sliderText(X.play.height)).toMatch(/^0\.40?\b/);
    expect(screen.getByText(X.play.never)).toBeInTheDocument();
    press(X.play.shoot);
    expect(status()).toContain(cm(S.ahead_cushion, "66"));
    pick(X.play.low);
    typeIn(`${X.play.speed} (m/s)`, "0.5");
    typeIn(`${X.play.way} (cm)`, "150");
    press(X.play.shoot);
    expect(status()).toMatch(new RegExp(cm(S.short, "\\d+")));
  });

  it("runs to the other ball, hits it and lets it go", async () => {
    motion(false);
    // The frames are taken by hand: each call lets 50 ms pass.
    let now = 0;
    let waiting: FrameRequestCallback[] = [];
    vi.stubGlobal("requestAnimationFrame", (call: FrameRequestCallback) => waiting.push(call));
    vi.stubGlobal("cancelAnimationFrame", () => {});
    const pass = (seconds: number) => {
      for (let k = 0; k < seconds * 20; k += 1) {
        const calls = waiting;
        waiting = [];
        now += 50;
        act(() => calls.forEach((call) => call(now)));
      }
    };
    renderWithProviders(<CueballPage />);
    await scene();
    press(X.play.shoot);
    pass(0.4);
    expect(status()).toContain(S.coming);
    pass(1.6);
    expect(status()).toContain(S.after);
  });

  it("sets up the high stroke and the perfectly elastic balls", async () => {
    renderWithProviders(<CueballPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    expect(sliderText(X.play.speed)).toMatch(/^2(\.0)?\b/);
    act(() => fireEvent.click(buttons[5]));
    press(X.play.shoot);
    expect(status()).toContain(cm(S.back, "165"));
  });

  it("previews the shot, no controls", async () => {
    renderWithProviders(<CueballPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

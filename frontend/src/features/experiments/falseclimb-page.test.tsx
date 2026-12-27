/**
 * The page on speeding up and climbing against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; the start's push; the four flights; the horizon in
 * sight; weak pushes; the run on faked frames; the check cases' "Set it up"; and the preview.
 *
 * Read for a reader who asked for reduced motion, but for the one test that lets the flight run.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { FalseclimbPage, FalseclimbPreview } from "./falseclimb-page";

const X = E.falseclimb;
const S = X.play.status;
const filled = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent)
    .join(" ");
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
/** Types `value` into a slider's number. */
const typeIn = (name: string, value: string) => {
  const box = screen.getByRole("textbox", { name });
  act(() => fireEvent.change(box, { target: { value } }));
  act(() => fireEvent.blur(box));
};
const flight = () => screen.findByRole("img", { name: X.view_scene });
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

describe("speeding up or climbing", () => {
  it("draws the flight, the feeling and the trick, every equation explained", async () => {
    renderWithProviders(<FalseclimbPage />);
    await flight();
    for (const name of [X.view_chart, X.view_push]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Two in the background, one in the trick, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    expect(status()).toContain(filled(S.faster, { s: "10", felt: "11.4", real: "0.0" }));
    expect(status()).toContain(S.all);
  });

  it("feels the climb as it is, the dive nose up and the braking nose down", async () => {
    renderWithProviders(<FalseclimbPage />);
    await flight();
    pick(X.play.flights.climb);
    expect(status()).toContain(filled(S.steady, { real: "11.8" }));
    pick(X.play.flights.dive);
    expect(status()).toContain(filled(S.faster, { s: "10", felt: "11.5", real: "−10.0" }));
    pick(X.play.flights.brake);
    expect(status()).toContain(filled(S.slower, { s: "10", felt: "−15.8", real: "0.0" }));
  });

  it("stands at the end of the push after a change, and the horizon takes the illusion away", async () => {
    renderWithProviders(<FalseclimbPage />);
    const view = await flight();
    const nose = (deg: string) => filled(X.scene.nose, { deg });
    // The page opens there too, so that the drawing shows what the status says.
    expect(view).toHaveTextContent(nose("11.4"));
    typeIn(`${X.play.push} (s)`, "8");
    expect(view).toHaveTextContent("8.0 s");
    expect(view).toHaveTextContent(nose("11.3"));
    pick(X.play.views.horizon);
    expect(status()).toContain(filled(S.seen, { real: "0.0" }));
    expect(view).not.toHaveTextContent(nose("11.3"));
  });

  it("says who noticed a weaker push", async () => {
    renderWithProviders(<FalseclimbPage />);
    await flight();
    typeIn(`${X.play.accel} (m/s²)`, "0.5");
    expect(status()).toContain(S.some);
    typeIn(`${X.play.accel} (m/s²)`, "0.2");
    expect(status()).toContain(S.none);
  });

  it("sets up a check case, flies it and lets the feeling fade", async () => {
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
    renderWithProviders(<FalseclimbPage />);
    const view = await flight();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    expect(sliderText(X.play.accel)).toMatch(/^4\.1\b/);
    expect(view).toHaveTextContent("0.0 s");
    pass(23);
    // Twelve seconds after the push the flight has ended, and nothing false is left to feel.
    expect(view).toHaveTextContent("22.0 s");
    expect(view).toHaveTextContent(filled(X.scene.nose, { deg: "0.1" }));
  });

  it("previews the flight, no controls", async () => {
    renderWithProviders(<FalseclimbPreview paused />);
    expect(await flight()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

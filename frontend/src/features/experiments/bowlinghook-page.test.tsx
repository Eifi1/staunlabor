/**
 * The page of the ball that turns late against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; the page's throw into the pocket; the same on a
 * dry lane, over the left edge, and on one all oil; a ball without spin; the throw running on faked frames; the check
 * cases' "Set it up"; and the preview.
 *
 * Read for a reader who asked for reduced motion, for whom a throw goes straight to its end, but for the one test that
 * lets the ball run.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { BowlinghookPage, BowlinghookPreview } from "./bowlinghook-page";

const X = E.bowlinghook;
const S = X.play.status;
const filled = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const left = (deg: string) => filled(S.way_left, { deg });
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
const lane = () => screen.findByRole("img", { name: X.view_lane });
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

describe("the ball that turns late", () => {
  it("draws the lane, the turning and the trick, every equation explained, and waits for the throw", async () => {
    renderWithProviders(<BowlinghookPage />);
    await lane();
    for (const name of [X.view_chart, X.view_trick]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Three in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(10);
    expect(status()).toContain(S.ready);
    expect(screen.getAllByText(X.play.not_yet)).toHaveLength(3);
  });

  it("comes into the pocket, on a dry lane goes over the left edge, on one all oil passes to the right", async () => {
    renderWithProviders(<BowlinghookPage />);
    await lane();
    press(X.play.throw);
    expect(status()).toContain(filled(S.pocket, { cm: "6.6", way: left("4.3") }));
    pick(X.play.lane_none);
    expect(status()).toContain(S.ready);
    press(X.play.throw);
    expect(status()).toContain(filled(S.gutter_left, { m: "12.8" }));
    pick(X.play.lane_whole);
    expect(screen.getByText(X.play.never)).toBeInTheDocument();
    press(X.play.throw);
    expect(status()).toContain(filled(S.beside_right, { cm: "33.5", way: left("0.8") }));
  });

  it("without spin runs straight on over the right edge", async () => {
    renderWithProviders(<BowlinghookPage />);
    await lane();
    typeIn(`${X.play.revs} (${X.play.revs_unit})`, "0");
    press(X.play.throw);
    expect(status()).toContain(filled(S.gutter_right, { m: "11.1" }));
  });

  it("says that a ball without spin still heads right, in the pocket and beside it", async () => {
    renderWithProviders(<BowlinghookPage />);
    await lane();
    typeIn(`${X.play.revs} (${X.play.revs_unit})`, "0");
    typeIn(`${X.play.aim} (°)`, "0.2");
    press(X.play.throw);
    expect(status()).toContain(filled(S.pocket, { cm: "6.4", way: filled(S.way_right, { deg: "0.2" }) }));
    typeIn(`${X.play.aim} (°)`, "1");
    press(X.play.throw);
    expect(status()).toContain(filled(S.beside_right, { cm: "31.9", way: filled(S.way_right, { deg: "1.0" }) }));
    typeIn(`${X.play.aim} (°)`, "0");
    press(X.play.throw);
    expect(status()).toContain(S.way_ahead);
  });

  it("slides over the oil, then over dry boards, and rolls", async () => {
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
    renderWithProviders(<BowlinghookPage />);
    await lane();
    press(X.play.throw);
    pass(1);
    expect(status()).toContain(S.oil);
    pass(2.7);
    expect(status()).toContain(S.dry);
    pass(0.9);
    expect(status()).toContain(S.rolling);
    pass(1);
    expect(status()).toContain(filled(S.pocket, { cm: "6.6", way: left("4.3") }));
  });

  it("sets up the competitive bowler and the lane of another's simulation", async () => {
    renderWithProviders(<BowlinghookPage />);
    await lane();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    expect(sliderText(X.play.revs)).toMatch(/^405\b/);
    act(() => fireEvent.click(buttons[5]));
    expect(sliderText(X.play.rotation)).toMatch(/^15\b/);
    press(X.play.throw);
    expect(status()).toContain(filled(S.beside_left, { cm: "27.7", way: left("2.1") }));
  });

  it("previews the throw, no controls", async () => {
    renderWithProviders(<BowlinghookPreview paused />);
    expect(await lane()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

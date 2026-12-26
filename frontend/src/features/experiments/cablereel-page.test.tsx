/**
 * The page about the cable reel against the engine's defaults (`src/test/experiments.ts`): the drawings, every equation explained; the
 * wound reel warmed on faked frames until 160 °C; the cable unrolled; a device both bear; a check case's "Set it up"; the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { CablereelPage, CablereelPreview } from "./cablereel-page";

const X = E.cablereel;
const S = X.status;
/** Hard spaces as plain ones: the page's text and the locale's are compared alike. */
const plain = (words: string | null) => (words ?? "").replace(/\u00a0/g, " ");
const page = () => plain(document.body.textContent);
/** A sentence of the locale with its figures in. */
const filled = (words: string, values: Record<string, string>) =>
  plain(Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), words));
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const typeIn = (name: string, value: string) => {
  const field = () => screen.getByRole<HTMLInputElement>("textbox", { name });
  act(() => fireEvent.change(field(), { target: { value } }));
  act(() => fireEvent.blur(field()));
};
const reel = () => screen.findByRole("img", { name: X.view_reel });
const turns = async () => (await reel()).querySelectorAll("circle").length;

/** Frames taken by hand: each lets 50 ms pass, six tenths of the reel's minutes; the first one only sets the clock. */
function fakeFrames() {
  let now = 0;
  let waiting: FrameRequestCallback[] = [];
  vi.stubGlobal("requestAnimationFrame", (call: FrameRequestCallback) => waiting.push(call));
  vi.stubGlobal("cancelAnimationFrame", () => {});
  return (frames: number) => {
    for (let k = 0; k < frames; k += 1) {
      const calls = waiting;
      waiting = [];
      now += 50;
      act(() => calls.forEach((call) => call(now)));
    }
  };
}

beforeEach(() => {
  mockExperiments();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("a cable wrapped in itself", () => {
  it("draws the reel, the temperatures and what the layers bear, every equation explained", async () => {
    renderWithProviders(<CablereelPage />);
    expect(await turns()).toBe(6 * 13);
    for (const name of [X.view_chart, X.view_bars]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Two in the model, one in how it is computed, one in the trick, six check cases.
    expect(legends()).toHaveLength(10);
    expect(page()).toContain(filled(S.start, { room: "30" }));
    expect(page()).toContain(filled(X.verdict.wound, { now: "1,010", free: "3,680" }));
    expect(page()).toContain(filled(X.verdict.no_rest, { watts: "2,000" }));
  });

  it("warms the wound reel past 60 °C and stops at 160 °C", async () => {
    const pass = fakeFrames();
    renderWithProviders(<CablereelPage />);
    await reel();
    press("Start");
    pass(12);
    expect(page()).toMatch(/After 7 min the hottest point is at 4\d\.\d °C\./);
    pass(30);
    expect(page()).toMatch(/After 25 min the hottest point is at 6\d\.\d °C\. For good/);
    pass(210);
    expect(page()).toContain(filled(S.short, { min: "146" }));
  }, 180_000);

  it("keeps the unrolled cable at 38 °C", async () => {
    const pass = fakeFrames();
    renderWithProviders(<CablereelPage />);
    await reel();
    typeIn(X.play.layers, "0");
    expect(await turns()).toBe(0);
    expect(page()).toContain(filled(X.verdict.unrolled, { free: "3,680" }));
    expect(page()).not.toContain(filled(X.verdict.no_rest, { watts: "2,000" }));
    press("Start");
    pass(70);
    expect(page()).toContain(filled(S.rest, { min: "36", hot: "38.2 °C" }));
  }, 180_000);

  it("comes to rest above 60 °C with one layer at 3600 W and says that this is too much", async () => {
    const pass = fakeFrames();
    renderWithProviders(<CablereelPage />);
    await reel();
    typeIn(`${X.play.watts} (W)`, "3600");
    typeIn(X.play.layers, "1");
    press("Start");
    pass(150);
    expect(page()).toMatch(/hardly gets any warmer\. The hottest point is at 77\.\d °C, more than the 60 °C allowed/);
  }, 180_000);

  it("sets up a check case", async () => {
    renderWithProviders(<CablereelPage />);
    await reel();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    expect(await turns()).toBe(3 * 13);
    expect(page()).toContain(filled(X.verdict.wound, { now: "1,590", free: "3,680" }));
  });

  it("previews the reel, no controls", async () => {
    renderWithProviders(<CablereelPreview paused />);
    expect(await reel()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

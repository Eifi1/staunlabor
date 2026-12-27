/**
 * The page of the fastest slide against a mocked engine whose defaults are the real engine's (`src/test/experiments.ts`): the
 * drawings, every equation explained; the straight slide at the start, a corner pulled, a slide worse than the straight one, the
 * corners laid on the arc and on the fastest track; the fastest one hidden until the first run; a run to the finish on frames
 * stepped by hand; the time's slider; a check case's "Set it up"; the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, within } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { FastestslidePage, FastestslidePreview } from "./fastestslide-page";

const X = E.fastestslide;
const P = X.play;
const S = P.status;
const plain = (text: string | null) => (text ?? "").replaceAll("\u00a0", " ");
const fill = (words: string, values: Record<string, string>) =>
  plain(Object.entries(values).reduce((all, [key, value]) => all.replaceAll(`{{${key}}}`, value), words));
/** The play's line, among the page's other live regions. */
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => plain(element.textContent))
    .join("\n");
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const view = () => screen.findByRole("img", { name: X.view_slide });
const corner = (number: number) => P.corner.replace("{{number}}", String(number));
const BEST = "1.018";

/** Steps the browser's frames by hand: `run(n)` plays `n` frames, 50 ms each. */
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
  return (count: number) => {
    for (let i = 0; i < count; i += 1) {
      act(() => {
        const callback = next;
        next = null;
        now += 50;
        callback?.(now);
      });
    }
  };
}

beforeEach(() => mockExperiments());

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("the fastest slide", () => {
  it("draws the slide, the prices and the strobe, every equation explained, the straight slide at first", async () => {
    renderWithProviders(<FastestslidePage />);
    await view();
    expect(screen.getByRole("img", { name: X.view_price })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_strobe })).toBeInTheDocument();
    // Five in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    expect(status()).toContain(fill(S.straight, { time: "1.428", more: "40.2", best: BEST }));
  });

  it("gets faster with the first corner pulled down, and slower than the straight one with the last pulled up", async () => {
    renderWithProviders(<FastestslidePage />);
    await view();
    setSlider(corner(1), "0.2");
    expect(status()).toContain(fill(S.slower, { time: "1.269", more: "24.6", best: BEST }));
    press(P.lay_line);
    setSlider(corner(5), "0.01");
    expect(status()).toContain("Even the straight slide is faster with 1.428 s");
  });

  it("lays the corners on the arc and on the fastest track", async () => {
    renderWithProviders(<FastestslidePage />);
    await view();
    press(P.lay_arc);
    expect(status()).toContain(fill(S.slower, { time: "1.158", more: "13.7", best: BEST }));
    press(P.lay_best);
    expect(status()).toContain(fill(S.near, { time: "1.027", more: "0.8", best: BEST }));
  });

  it("shows the fastest slide only from the first run on, and runs to the finish", async () => {
    const run = frames();
    renderWithProviders(<FastestslidePage />);
    const drawing = within(await view());
    expect(drawing.queryByText(X.scene.best)).not.toBeInTheDocument();
    press("Start");
    expect(drawing.getByText(X.scene.best)).toBeInTheDocument();
    run(20);
    expect(screen.getByRole("button", { name: "Pause" })).toBeInTheDocument();
    // 1.43 s at a quarter of the pace: 115 frames of 50 ms.
    run(120);
    expect(sliderText(P.clock)).toMatch(/^1\.43/);
    expect(screen.getByRole("button", { name: "Start" })).toBeInTheDocument();
  });

  it("moves the finish and keeps the corners within the frame", async () => {
    renderWithProviders(<FastestslidePage />);
    await view();
    setSlider(corner(3), "2.2");
    setSlider(P.run, "1");
    expect(sliderText(P.run)).toMatch(/^1\.0/);
    expect(sliderText(corner(3))).toMatch(/^1\.40/);
  });

  it("sets a check case up: Galileo's quarter circle", async () => {
    renderWithProviders(<FastestslidePage />);
    await view();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    expect(sliderText(P.run)).toMatch(/^1\.0/);
    expect(status()).toContain(fill(S.slower, { time: "0.593", more: "1.7", best: "0.583" }));
  });

  it("previews the race, no controls", async () => {
    renderWithProviders(<FastestslidePreview paused />);
    expect(await view()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

/**
 * The page of the rock that flows upwards against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the four drawings, every equation explained; nothing
 * moving until the reader starts it; a run timed from the rock's appearing to the press, its
 * ring in the chart and its clearing; a run stopped, or left alone, that counts for nothing;
 * the sliders' four outcomes; the check cases' "Set it up"; and the preview. Frames are
 * stepped by hand.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { WaterfallPage, WaterfallPreview } from "./waterfall-page";

const T = E.waterfall;
const S = T.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const says = (line: string, values: Record<string, string> = {}) =>
  waitFor(() =>
    expect(screen.getAllByRole("status").map((element) => element.textContent)).toContain(fill(line, values)),
  );
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const scene = () => screen.findByRole("img", { name: T.view_scene });

/** Steps the browser's frames by hand: `run(s)` plays `s` seconds, ten frames each. */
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
  return (seconds: number) => {
    for (let i = 0; i < Math.round(10 * seconds); i += 1) {
      act(() => {
        const callback = next;
        next = null;
        now += 100;
        callback?.(now);
      });
    }
  };
}

beforeEach(() => {
  mockExperiments();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("the rock that flows upwards", () => {
  it("draws the rock, the cells, the durations and the balance, and moves nothing by itself", async () => {
    renderWithProviders(<WaterfallPage />);
    await scene();
    for (const name of [T.view_cells, T.view_duration, T.view_trick]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // Four in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    await says(S.up, { s: "18.6" });
    expect(screen.queryByTestId("water")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: T.play.press })).toBeDisabled();
    expect(screen.getAllByTestId("measured")).toHaveLength(5);
    expect(screen.queryByTestId("own")).not.toBeInTheDocument();
  });

  it("times the reader from the rock's appearing to the press, and clears his times", async () => {
    renderWithProviders(<WaterfallPage />);
    await scene();
    const run = frames();
    setSlider(T.play.down, 5);
    press(T.play.start);
    // The first frame only starts the clock.
    run(0.1);
    run(3.5);
    await says(S.falls);
    expect(screen.getByTestId("water")).toBeInTheDocument();
    expect(screen.getByText(fill(T.play.left, { s: "2" }))).toBeInTheDocument();
    expect(screen.getByRole("button", { name: T.play.press })).toBeDisabled();
    run(1.6);
    await says(S.stands);
    expect(screen.queryByTestId("water")).not.toBeInTheDocument();
    run(3.9);
    press(T.play.press);
    await says(S.yours, { own: "4.0", model: "1.9" });
    expect(screen.getAllByTestId("own")).toHaveLength(1);
    press(T.play.forget);
    expect(screen.queryByTestId("own")).not.toBeInTheDocument();
    await says(S.up, { s: "1.9" });
  });

  it("counts nothing for a run stopped or left alone", async () => {
    renderWithProviders(<WaterfallPage />);
    await scene();
    const run = frames();
    setSlider(T.play.down, 2);
    press(T.play.start);
    run(1);
    press(T.play.stop);
    await says(S.none);
    press(T.play.start);
    run(63);
    await says(S.none);
    expect(screen.queryByTestId("own")).not.toBeInTheDocument();
  }, 180_000);

  it("lets the rock climb, sink or stand by what ran before", async () => {
    renderWithProviders(<WaterfallPage />);
    await scene();
    setSlider(T.play.down, 20);
    await says(S.up, { s: "16.2" });
    setSlider(T.play.up, 10);
    await says(S.none);
    expect(screen.queryByTestId("lasts")).not.toBeInTheDocument();
    setSlider(T.play.up, 60);
    await says(S.down, { s: "20.3" });
    expect(screen.getByTestId("lasts")).toBeInTheDocument();
  });

  it("sets up the run back and forth and the two minutes", async () => {
    renderWithProviders(<WaterfallPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    await says(S.none);
    act(() => fireEvent.click(buttons[1]));
    await says(S.up, { s: "20.8" });
  });

  it("previews the falling water without controls", () => {
    renderWithProviders(<WaterfallPreview paused />);
    expect(screen.getByRole("img", { name: T.view_scene })).toBeInTheDocument();
    expect(screen.getByTestId("water")).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

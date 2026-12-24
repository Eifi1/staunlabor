/**
 * The page of the two lights that are one movement against a mocked engine whose answer is the
 * real engine's (`src/test/experiments.ts`): the three drawings, every equation explained;
 * nothing blinking until the reader starts it; a pass left to right, a dark second and the way
 * back; no more than two flashes a second while a slider is dragged or the run stopped and
 * started; the reader's answers, their marks in the chart and their clearing; the sliders'
 * three outcomes; the check cases' "Set it up"; and the preview. Frames are stepped by hand.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { PhiPage, PhiPreview } from "./phi-page";

const T = E.phi;
const S = T.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const says = (line: string, values: Record<string, string> = {}) =>
  waitFor(() =>
    expect(screen.getAllByRole("status").map((element) => element.textContent)).toContain(fill(line, values)),
  );
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const scene = () => screen.findByRole("img", { name: T.view_scene });
const shining = () =>
  (["left", "right"] as const).filter((side) => screen.queryByTestId(`light-${side}`) !== null).join(" and ");

/** Steps the browser's frames by hand: `run(n)` plays `n` frames, 10 ms each. */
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
        now += 10;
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

describe("two lights, one movement", () => {
  it("draws the lights, the chart and the trick, and blinks nothing by itself", async () => {
    renderWithProviders(<PhiPage />);
    await scene();
    for (const name of [T.view_chart, T.view_trick]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // Three in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(10);
    await says(S.moves, { s: "80" });
    expect(shining()).toBe("");
    expect(screen.getAllByTestId("wertheimer")).toHaveLength(3);
    expect(screen.queryByTestId("sight")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: T.words.moves })).toBeDisabled();
  });

  it("flashes left, then right, waits a dark second and comes back", async () => {
    renderWithProviders(<PhiPage />);
    await scene();
    const run = frames();
    press(T.play.start);
    // The first frame begins the pass: 0 ms.
    run(1);
    expect(shining()).toBe("left");
    run(5);
    expect(shining()).toBe("");
    run(4);
    expect(shining()).toBe("right");
    run(20);
    expect(shining()).toBe("");
    // The pass is 80 + 40 + 1000 ms long; the next begins with the right light.
    run(83);
    expect(shining()).toBe("right");
    run(9);
    expect(shining()).toBe("left");
    press(T.play.stop);
    expect(shining()).toBe("");
  });

  it("never begins more than two flashes in a second, however often a slider or the button is moved", async () => {
    renderWithProviders(<PhiPage />);
    await scene();
    const run = frames();
    press(T.play.start);
    const starts: number[] = [];
    let before = "";
    for (let frame = 0; frame < 420; frame += 1) {
      run(1);
      const now = shining();
      for (const side of ["left", "right"]) {
        if (now.includes(side) && !before.includes(side)) starts.push(frame);
      }
      before = now;
      // A drag with a step in every frame, then a pause in which a pass shows, then stop and start.
      if (frame < 150) setSlider(T.play.delay, 10 * (1 + (frame % 40)));
      else if (frame > 281 && frame % 2 === 0) press(T.play.stop);
      else if (frame > 281) press(T.play.start);
      if (shining() === "") before = "";
    }
    // Frames are 10 ms apart: a second is a hundred of them.
    expect(starts.length).toBeGreaterThan(3);
    for (const start of starts) {
      expect(starts.filter((other) => other >= start && other <= start + 100).length).toBeLessThanOrEqual(2);
    }
  }, 180_000);

  it("keeps the reader's answers in the chart, one for each delay, and clears them", async () => {
    renderWithProviders(<PhiPage />);
    await scene();
    const run = frames();
    press(T.play.start);
    run(3);
    press(T.words.moves);
    await says(S.yours, { own: T.words.moves, model: T.words.moves });
    press(T.words.after);
    await says(S.yours, { own: T.words.after, model: T.words.moves });
    expect(screen.getAllByTestId("sight")).toHaveLength(1);
    setSlider(T.play.delay, 300);
    await says(S.after, { s: "300" });
    press(T.words.after);
    expect(screen.getAllByTestId("sight")).toHaveLength(2);
    press(T.play.forget);
    expect(screen.queryByTestId("sight")).not.toBeInTheDocument();
    press(T.words.after);
    expect(screen.getAllByTestId("sight")).toHaveLength(1);
    // Another distance is another chart.
    setSlider(T.play.apart, 60);
    expect(screen.queryByTestId("sight")).not.toBeInTheDocument();
  });

  it("sees both at once, one that jumps or one after the other, by the delay", async () => {
    renderWithProviders(<PhiPage />);
    await scene();
    setSlider(T.play.delay, 0);
    await says(S.together, { s: "0" });
    setSlider(T.play.delay, 170);
    await says(S.moves, { s: "170" });
    setSlider(T.play.delay, 180);
    await says(S.after, { s: "180" });
    // Longer flashes push the limit out.
    setSlider(T.play.flash, 200);
    await says(S.moves, { s: "180" });
  });

  it("sets up Wertheimer's 30 and 56 ms", async () => {
    renderWithProviders(<PhiPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    await says(S.together, { s: "30" });
    act(() => fireEvent.click(buttons[2]));
    await says(S.moves, { s: "56" });
  });

  it("previews one light that shines, without controls", () => {
    renderWithProviders(<PhiPreview paused />);
    expect(screen.getByRole("img", { name: T.view_scene })).toBeInTheDocument();
    expect(shining()).toBe("left");
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

/**
 * The page of the vanishing dots against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the
 * drawings, every equation explained; nothing turning until the reader starts it; a run with one gap, by the button and by the
 * space bar, one without, and one stopped too soon; the laboratory's sentence for one dot and for three; the check cases' "Set it
 * up"; and the preview. Frames are stepped by hand.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { LENGTH_S } from "./simulate/vanishingdots";
import { VanishingdotsPage, VanishingdotsPreview } from "./vanishingdots-page";

const T = E.vanishingdots;
const S = T.run.status;
/** The page's text with its hard spaces made plain. */
const plain = (text: string) => text.replaceAll("\u00a0", " ");
const fill = (line: string, values: Record<string, string>) =>
  plain(Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line));
/** The page's own line; the tiles have empty status regions of their own. */
const status = () => plain(document.querySelector("p[role=status]")?.textContent ?? "");
const body = () => plain(document.body.textContent ?? "");
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
/** How many dots: the choice's options are radios. */
const choose = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const scene = () => screen.findByRole("img", { name: T.view.scene });
const turned = () => screen.getByTestId("pattern").getAttribute("transform");

/** The kit's loop takes at most 50 ms a frame: `run(n)` plays `n` frames of that. */
const FRAME_S = 0.05;
function frames() {
  let next: FrameRequestCallback | null = null;
  // Well ahead of the browser's own clock, which the loop starts from: so its first frame counts whole too.
  let now = performance.now() + 60_000;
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
        now += 1000 * FRAME_S;
        callback?.(now);
      });
    }
  };
}
/** More frames than a whole run has. */
const TO_THE_END = Math.ceil(LENGTH_S / FRAME_S) + 5;

beforeEach(() => {
  mockExperiments();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("the dots that vanish", () => {
  it("draws its four pictures, explains every formula, and turns nothing by itself", async () => {
    renderWithProviders(<VanishingdotsPage />);
    await scene();
    for (const name of [T.view.times, T.view.chart, T.view.rate]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // Three in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    expect(status()).toBe(plain(S.idle));
    expect(turned()).toBe("rotate(0.00)");
    expect(screen.getAllByTestId("dot")).toHaveLength(3);
    expect(screen.queryByTestId("own")).not.toBeInTheDocument();
    expect(screen.getAllByTestId("lot-span").length).toBeGreaterThan(0);
  });

  it("takes a run with the button held once, and draws it", async () => {
    renderWithProviders(<VanishingdotsPage />);
    await scene();
    const run = frames();
    press(T.run.start);
    expect(status()).toBe(plain(S.on));
    run(100);
    expect(turned()).not.toBe("rotate(0.00)");
    const button = screen.getByRole("button", { name: T.run.gone });
    act(() => fireEvent.pointerDown(button));
    expect(button).toHaveAttribute("aria-pressed", "true");
    run(60);
    act(() => fireEvent.pointerUp(button));
    // Nothing is told before the end.
    expect(status()).toBe(plain(S.on));
    run(TO_THE_END - 160);
    expect(status()).toBe(fill(S.done, { seconds: "30", pct: "10", times: "1", gone: "3.0" }));
    expect(screen.getAllByTestId("own-span")).toHaveLength(1);
    expect(screen.getAllByTestId("own")).toHaveLength(1);
    // A run with three dots is not drawn among those with one.
    choose(T.run.dot_counts["1"]);
    expect(screen.queryByTestId("own")).not.toBeInTheDocument();
    expect(status()).toBe(plain(S.idle));
  }, 180_000);

  it("takes the space bar for the button, and the end of the run for letting go", async () => {
    renderWithProviders(<VanishingdotsPage />);
    await scene();
    const run = frames();
    press(T.run.start);
    run(300);
    act(() => fireEvent.keyDown(window, { key: " " }));
    run(TO_THE_END - 300);
    expect(status()).toBe(fill(S.done, { seconds: "30", pct: "50", times: "1", gone: "15.0" }));
    act(() => fireEvent.keyUp(window, { key: " " }));
    expect(status()).toBe(fill(S.done, { seconds: "30", pct: "50", times: "1", gone: "15.0" }));
  }, 180_000);

  it("says so when nothing went missing, and gives no result for a run stopped too soon", async () => {
    renderWithProviders(<VanishingdotsPage />);
    await scene();
    const run = frames();
    press(T.run.start);
    run(100);
    press(T.run.stop);
    expect(status()).toBe(plain(S.short));
    press(T.run.start);
    run(300);
    press(T.run.stop);
    expect(status()).toBe(fill(S.none, { seconds: "15" }));
    expect(screen.getAllByTestId("own")).toHaveLength(1);
  }, 180_000);

  it("tells the laboratory's numbers for three dots and for one, with and without a pattern", async () => {
    renderWithProviders(<VanishingdotsPage />);
    await scene();
    expect(body()).toContain(fill(T.study.three, { pct: "58", rate: "18.4", all: "1.6" }));
    choose(T.run.dot_counts["1"]);
    expect(screen.getAllByTestId("dot")).toHaveLength(1);
    await waitFor(() => expect(body()).toContain(fill(T.study.one, { pct: "25", rate: "10.9" })));
    choose(T.run.patterns.none);
    expect(screen.queryByTestId("pattern")).not.toBeInTheDocument();
    await waitFor(() => expect(body()).toContain(fill(T.study.one, { pct: "4", rate: "2.2" })));
    setSlider(T.run.step, 1);
    await waitFor(() => expect(body()).toContain(fill(T.study.one, { pct: "33", rate: "4.8" })));
  });

  it("sets up the check cases", async () => {
    renderWithProviders(<VanishingdotsPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    await waitFor(() => expect(body()).toContain(fill(T.study.one, { pct: "52", rate: "4.1" })));
    act(() => fireEvent.click(buttons[5]));
    await waitFor(() => expect(sliderText(T.run.wide)).toContain("18.4"));
  });

  it("previews the dots before their pattern, without controls", async () => {
    renderWithProviders(<VanishingdotsPreview paused />);
    await scene();
    expect(screen.getAllByTestId("dot")).toHaveLength(3);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

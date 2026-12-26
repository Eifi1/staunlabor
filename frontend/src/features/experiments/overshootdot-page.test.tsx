/**
 * The page of the dot that runs on against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; nothing moving until the reader starts it; a pass
 * from the dark to the question, and the place told by a click, or by the cross and its button; Stop; a whole run by hand
 * and the model's; the rule beside the laboratory in all its cases; the check cases' "Set it up"; and the preview. Frames
 * are stepped by hand.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { OvershootdotPage, OvershootdotPreview } from "./overshootdot-page";
import {
  AFTER_MS,
  BEFORE_MS,
  WAY_PCT,
  answers,
  plan,
  shiftPct,
  tally,
  wayMs,
  type Pass,
} from "./simulate/overshootdot";

const T = E.overshootdot;
const S = T.run.status;
const R = T.play.status;
/** The page's text with its hard spaces made plain. */
const plain = (text: string) => text.replaceAll("\u00a0", " ");
const fill = (line: string, values: Record<string, string>) =>
  plain(Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line));
/** The two cards' own lines: the run's first, then the rule's. */
const statuses = () => [...document.querySelectorAll("p[role=status]")].map((line) => plain(line.textContent ?? ""));
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const scene = () => screen.findByRole("img", { name: T.view.scene });

/** Steps the browser's frames by hand: `run(n)` plays `n` frames of `ms` each. */
function frames(ms: number) {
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
        now += ms;
        callback?.(now);
      });
    }
  };
}
/** The frames of `ms` from a pass's start to its question: one that sets the clock, then the pass. */
const toQuestion = (pass: Pass, ms: number) =>
  2 + Math.ceil((BEFORE_MS + wayMs(WAY_PCT, pass.speed_pct_s) + AFTER_MS) / ms);

beforeEach(() => {
  mockExperiments();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("the dot that runs on", () => {
  it("draws its five pictures, explains every formula, and moves nothing by itself", async () => {
    renderWithProviders(<OvershootdotPage />);
    await scene();
    for (const name of [T.view.tries, T.view.places, T.view.chart, T.view.lead]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // Two in the model, two in how it is computed, five check cases.
    expect(legends()).toHaveLength(9);
    expect(statuses()).toEqual([plain(S.idle), fill(R.less, { speed: "11.3", rule: "20.4", lab: "29.0" })]);
    expect(screen.queryByTestId("dot")).not.toBeInTheDocument();
    expect(screen.queryByTestId("try")).not.toBeInTheDocument();
    expect(screen.getAllByTestId("lead")).toHaveLength(9);
  });

  it("lets the dot go by, asks in the dark, and takes a click for the place", async () => {
    renderWithProviders(<OvershootdotPage />);
    const view = await scene();
    const run = frames(20);
    const [first] = plan(1);
    press(T.run.start);
    expect(statuses()[0]).toBe(fill(S.look, { n: "1", all: "12" }));
    run(2 + BEFORE_MS / 20);
    expect(screen.getByTestId("dot")).toBeInTheDocument();
    run(toQuestion(first, 20) - 2 - BEFORE_MS / 20);
    expect(screen.queryByTestId("dot")).not.toBeInTheDocument();
    expect(statuses()[0]).toBe(fill(S.ask, { n: "1", all: "12" }));
    // jsdom lays nothing out: the drawing stands on the screen in its own units.
    view.getBoundingClientRect = () => ({ left: 0, top: 0, width: 380, height: 150 }) as DOMRect;
    act(() => fireEvent.click(view, { clientX: 190, clientY: 75 }));
    expect(statuses()[0]).toBe(fill(S.look, { n: "2", all: "12" }));
    // No pass tells its result.
    expect(screen.queryByTestId("try")).not.toBeInTheDocument();
  }, 60_000);

  it("takes the button's place only once the cross is set, and stops at once", async () => {
    renderWithProviders(<OvershootdotPage />);
    await scene();
    const run = frames(50);
    press(T.run.start);
    run(toQuestion(plan(1)[0], 50));
    press(T.run.take);
    expect(statuses()[0]).toBe(fill(S.ask, { n: "1", all: "12" }));
    setSlider(T.run.cross, 60);
    expect(screen.getByTestId("cross")).toBeInTheDocument();
    press(T.run.take);
    expect(statuses()[0]).toBe(fill(S.look, { n: "2", all: "12" }));
    press(T.run.stop);
    expect(statuses()[0]).toBe(plain(S.stopped));
    press(T.run.start);
    expect(statuses()[0]).toBe(fill(S.look, { n: "2", all: "12" }));
  }, 60_000);

  it("takes a whole run and tells the mean, which stays while the model's numbers change", async () => {
    renderWithProviders(<OvershootdotPage />);
    await scene();
    const run = frames(50);
    press(T.run.start);
    for (const pass of plan(1)) {
      run(toQuestion(pass, 50));
      // Four percent ahead of the way's end: at 50 ms a picture the dot goes out up to 5 % before it.
      setSlider(T.run.cross, Math.round(pass.end_pct + 4 * pass.heading));
      press(T.run.take);
    }
    const [before, after] = plain(S.ahead).split(/\{\{pct\}\}[^]*\{\{band\}\}/);
    expect(statuses()[0].startsWith(`${plain(S.you)} ${before}`)).toBe(true);
    expect(statuses()[0].endsWith(after)).toBe(true);
    expect(screen.getAllByTestId("try")).toHaveLength(12);
    expect(screen.getAllByTestId("own")).toHaveLength(3);
    setSlider(T.play.run_on, 40);
    expect(screen.getAllByTestId("own")).toHaveLength(3);
  }, 180_000);

  it("lets the model answer, until its numbers change", async () => {
    renderWithProviders(<OvershootdotPage />);
    await scene();
    press(T.run.model);
    const passes = plan(2);
    const pointed = answers({ widths_away: 2.5, speed_pct_s: 50, run_on_ms: 30, scatter_pct: 1 }, passes, 2);
    const { mean, band } = tally(passes.map((p, i) => shiftPct(p.heading, p.end_pct, pointed[i])));
    const told = fill(S.ahead, { pct: mean.toFixed(2), band: band.toFixed(2) });
    await waitFor(() => expect(statuses()[0]).toBe(`${plain(S.model)} ${told}`));
    expect(screen.getAllByTestId("try")).toHaveLength(12);
    // Another speed or seat leaves the run alone, another scatter is another model.
    setSlider(T.play.speed, 80);
    expect(screen.getAllByTestId("own")).toHaveLength(3);
    setSlider(T.play.scatter, 2);
    expect(screen.queryByTestId("own")).not.toBeInTheDocument();
    expect(statuses()[0]).toBe(plain(S.idle));
  });

  it("says how the rule stands beside the laboratory", async () => {
    renderWithProviders(<OvershootdotPage />);
    await scene();
    setSlider(T.play.speed, 100);
    await waitFor(() => expect(statuses()[1]).toBe(fill(R.more, { speed: "22.6", rule: "40.7", lab: "32.4" })));
    setSlider(T.play.run_on, 24);
    await waitFor(() => expect(statuses()[1]).toBe(fill(R.same, { speed: "22.6", rule: "32.6", lab: "32.4" })));
    setSlider(T.play.run_on, 0);
    await waitFor(() => expect(statuses()[1]).toBe(fill(R.none, { speed: "22.6", lab: "32.4" })));
    setSlider(T.play.speed, 3);
    await waitFor(() => expect(statuses()[1]).toBe(fill(R.silent, { speed: "0.7", rule: "0.0" })));
    expect(screen.queryByTestId("laboratory")).not.toBeInTheDocument();
  });

  it("sets up the check cases", async () => {
    renderWithProviders(<OvershootdotPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(5);
    act(() => fireEvent.click(buttons[3]));
    await waitFor(() => expect(statuses()[1]).toBe(fill(R.same, { speed: "2.0", rule: "5.9", lab: "5.9" })));
    act(() => fireEvent.click(buttons[4]));
    await waitFor(() => expect(statuses()[1]).toBe(fill(R.same, { speed: "69.3", rule: "62.4", lab: "62.2" })));
  });

  it("previews the dot on its way, without controls", () => {
    renderWithProviders(<OvershootdotPreview paused />);
    expect(screen.getByTestId("dot")).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

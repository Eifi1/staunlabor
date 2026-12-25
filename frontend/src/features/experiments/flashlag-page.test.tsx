/**
 * The page of the flash that lags against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the four drawings, every equation explained; nothing moving until the reader starts it; a
 * pass with its one flash, level at first and further ahead after "behind"; the answers' sides by the bar's direction;
 * Stop; a whole run by hand and the model's; the four bars and what the explanations expect; the check cases' "Set it
 * up"; and the preview. Frames are stepped by hand.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { FlashlagPage, FlashlagPreview } from "./flashlag-page";
import { answers, course } from "./simulate/flashlag";

const T = E.flashlag;
const S = T.run.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The two cards' own lines: the run's first, then the explanations'. */
const statuses = () => [...document.querySelectorAll("p[role=status]")].map((line) => line.textContent ?? "");
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const scene = () => screen.findByRole("img", { name: T.view_scene });
const at = (id: "bar" | "flash") => Number(screen.getByTestId(id).getAttribute("x"));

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
/** From a pass's first frame to the flash, and from there to the question: at 0, 1000 and beyond 1700 ms. */
const TO_FLASH = 101;
const TO_QUESTION = 71;

beforeEach(() => {
  mockExperiments();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("the flash that lags", () => {
  it("draws the bar, the stairs, the explanations and the trick, and moves nothing by itself", async () => {
    renderWithProviders(<FlashlagPage />);
    await scene();
    for (const name of [T.view_chart, T.view_expected, T.view_trick]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // Four in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    expect(statuses()).toEqual([S.idle, `${T.play.afters.on} ${fill(T.play.status.same, { ms: "40" })}`]);
    expect(at("bar")).toBe(at("flash"));
    // The foreseen place misses three of the four bars, the sooner seen one that only starts.
    expect(screen.getAllByTestId("miss")).toHaveLength(4);
    expect(screen.queryByTestId("answer")).not.toBeInTheDocument();
  });

  it("flashes once a pass, level at first, and further ahead once the flash was called behind", async () => {
    renderWithProviders(<FlashlagPage />);
    await scene();
    const run = frames();
    press(T.run.start);
    run(TO_FLASH - 1);
    expect(screen.queryByTestId("flash")).not.toBeInTheDocument();
    run(1);
    expect(at("flash")).toBeCloseTo(at("bar"), 9);
    run(1);
    expect(screen.queryByTestId("flash")).not.toBeInTheDocument();
    // An answer before the question is not taken.
    press(T.run.left);
    expect(screen.queryByTestId("answer")).not.toBeInTheDocument();
    run(TO_QUESTION - 1);
    expect(statuses()[0]).toBe(S.ask);
    expect(screen.queryByTestId("bar")).not.toBeInTheDocument();
    // The first bar goes to the right: a flash on its left was behind, so the next one is 40 ms ahead, to the left now.
    press(T.run.left);
    expect(statuses()[0]).toBe(fill(S.look, { n: "2" }));
    run(TO_FLASH);
    // 40 ms at 40 % a second are 1.6 % of 400.
    expect(at("flash") - at("bar")).toBeCloseTo(-6.4, 9);
  });

  it("stops at once, keeps the answers and begins anew", async () => {
    renderWithProviders(<FlashlagPage />);
    await scene();
    const run = frames();
    press(T.run.start);
    run(TO_FLASH + TO_QUESTION);
    press(T.run.right);
    run(20);
    press(T.run.stop);
    expect(statuses()[0]).toBe(S.stopped);
    expect(screen.getAllByTestId("answer")).toHaveLength(1);
    // Another bar is another run.
    pick(T.run.afters.stops);
    expect(statuses()[0]).toBe(S.idle);
    expect(screen.queryByTestId("answer")).not.toBeInTheDocument();
  });

  it("takes a whole run and sets its result beside the explanations", async () => {
    renderWithProviders(<FlashlagPage />);
    await scene();
    const run = frames();
    press(T.run.start);
    // Behind up to a lead of 80 ms, ahead beyond it.
    const said: boolean[] = [];
    while (course(said).found_ms === null) {
      const behind = course(said).next_ms <= 80;
      run(TO_FLASH + TO_QUESTION);
      press(behind === (said.length % 2 === 0) ? T.run.left : T.run.right);
      said.push(behind);
    }
    const ms = course(said).found_ms ?? 0;
    expect(ms).toBe(90);
    expect(statuses()[0]).toBe(`${S.you} ${fill(S.ahead, { ms: "90", pct: "3.6" })}`);
    expect(screen.getByTestId("found")).toBeInTheDocument();
    expect(screen.getByTestId("row-you")).toBeInTheDocument();
    // The reader's own stays while the model's numbers change, and goes with another speed.
    setSlider(T.play.lag, 60);
    expect(screen.getByTestId("row-you")).toBeInTheDocument();
    setSlider(T.run.speed, 20);
    expect(screen.queryByTestId("row-you")).not.toBeInTheDocument();
  }, 180_000);

  it("lets the model answer, for a bar that goes on and for one that turns", async () => {
    renderWithProviders(<FlashlagPage />);
    await scene();
    const found = course(answers(40, 40, 1)).found_ms ?? 0;
    press(T.run.model);
    await waitFor(() => expect(statuses()[0].startsWith(S.model)).toBe(true));
    expect(screen.getAllByTestId("answer")).toHaveLength(answers(40, 40, 1).length);
    expect(statuses()[0]).toContain(`${Math.round(Math.abs(found))} ms`);
    expect(screen.getByTestId("row-model")).toBeInTheDocument();
    pick(T.run.afters.turns);
    expect(screen.queryByTestId("row-model")).not.toBeInTheDocument();
    pick(T.run.afters.on);
    expect(screen.getByTestId("row-model")).toBeInTheDocument();
    setSlider(T.play.scatter, 60);
    expect(screen.queryByTestId("row-model")).not.toBeInTheDocument();
  });

  it("parts the explanations once the bar does something else, unless it does so after the window", async () => {
    renderWithProviders(<FlashlagPage />);
    await scene();
    const apart = (after: string, ms: string) => `${after} ${fill(T.play.status.apart, { ms })}`;
    pick(T.run.afters.stops);
    await waitFor(() => expect(statuses()[1]).toBe(apart(T.play.afters.stops, "40")));
    pick(T.run.afters.turns);
    await waitFor(() => expect(statuses()[1]).toBe(apart(T.play.afters.turns, "80")));
    expect(screen.getByTestId("row-measured")).toBeInTheDocument();
    setSlider(T.run.change, 80);
    await waitFor(() => expect(statuses()[1]).toBe(`${T.play.afters.turns} ${fill(T.play.status.same, { ms: "40" })}`));
    // Measured was the turn at once.
    expect(screen.queryByTestId("row-measured")).not.toBeInTheDocument();
    pick(T.run.afters.starts);
    await waitFor(() => expect(statuses()[1]).toBe(apart(T.play.afters.starts, "40")));
    expect(screen.getByRole("slider", { name: T.run.change })).toBeDisabled();
  });

  it("sets up the check cases", async () => {
    renderWithProviders(<FlashlagPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[2]));
    await waitFor(() =>
      expect(statuses()[1]).toBe(`${T.play.afters.turns} ${fill(T.play.status.apart, { ms: "30" })}`),
    );
    act(() => fireEvent.click(buttons[0]));
    await waitFor(() => expect(statuses()[1]).toBe(`${T.play.afters.on} ${fill(T.play.status.same, { ms: "15" })}`));
  });

  it("previews the flash beside the bar, without controls", () => {
    renderWithProviders(<FlashlagPreview paused />);
    expect(at("bar")).toBe(at("flash"));
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

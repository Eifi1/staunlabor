/**
 * The page of the face with its eyes and mouth turned over against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; a way there and back on faked frames with a mark on
 * each; marks by hand, few, sure and unsure; the parts one can turn over; the late hand's sentences; the check cases' "Set it
 * up"; the preview. Frames are stepped by hand.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, within } from "@testing-library/react";
import { E, legends, mockExperiments } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { UpsidedownfacePage, UpsidedownfacePreview } from "./upsidedownface-page";

const X = E.upsidedownface;
const S = X.turn.status;
const plain = (text: string) => text.replaceAll("\u00a0", " ");
const fill = (line: string, values: Record<string, string>) =>
  plain(Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line));
/** The first card's own line; the model's stands in the second. */
const status = () => plain(document.querySelector("p[role=status]")?.textContent ?? "");
const modelStatus = () => plain(document.querySelector("p[aria-live=polite]")?.textContent ?? "");
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const typeIn = (name: string, value: string) => {
  const box = screen.getByRole("textbox", { name });
  act(() => fireEvent.change(box, { target: { value } }));
  act(() => fireEvent.blur(box));
};
const faceTo = (angle: number) => typeIn(`${X.turn.angle} (°)`, String(angle));
const view = () => screen.findByRole("img", { name: X.view_face });
/** The face's angle, as it is drawn. */
const angle = () => Number(/rotate\((.+?)\)/.exec(screen.getByTestId("face").getAttribute("transform")!)![1]);

/** Steps the browser's frames by hand: `run(n, ms)` plays `n` frames, `ms` apart. */
function frames() {
  const waiting = new Map<number, FrameRequestCallback>();
  let id = 0;
  let now = 1000;
  vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => {
    id += 1;
    waiting.set(id, callback);
    return id;
  });
  vi.stubGlobal("cancelAnimationFrame", (gone: number) => waiting.delete(gone));
  return (count: number, ms: number) => {
    for (let i = 0; i < count; i += 1) {
      act(() => {
        const due = [...waiting.values()];
        waiting.clear();
        now += ms;
        for (const callback of due) callback(now);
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

describe("the face with its eyes and mouth turned over", () => {
  it("stands upside down and still, the model and the pairs of 2014 drawn, every equation explained", async () => {
    renderWithProviders(<UpsidedownfacePage />);
    await view();
    expect(angle()).toBe(180);
    expect(status()).toBe(plain(S.idle));
    for (const name of [X.view_model, X.view_pairs]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    expect(screen.queryByRole("img", { name: X.view_marks })).not.toBeInTheDocument();
    // Two in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(10);
    // The pairs told apart, upright and upside down.
    const pairs = within(screen.getByRole("img", { name: X.view_pairs }));
    for (const told of ["83", "9", "87", "32", "86", "45"]) expect(pairs.getByText(told)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: X.turn.mark })).toBeDisabled();
  });

  it("turns upright and back, one mark a way", { timeout: 180_000 }, async () => {
    const run = frames();
    renderWithProviders(<UpsidedownfacePage />);
    await view();
    press("Start");
    expect(status()).toBe(plain(S.press_toward));
    run(140, 50);
    expect(angle()).toBeGreaterThan(80);
    expect(angle()).toBeLessThan(110);
    press(X.turn.mark);
    expect(status()).toBe(plain(S.kept));
    expect(screen.getByRole("button", { name: X.turn.mark })).toBeDisabled();
    run(200, 50);
    expect(angle()).toBe(0);
    expect(status()).toBe(plain(S.other_way));
    press("Start");
    expect(status()).toBe(plain(S.press_away));
    run(160, 50);
    press(X.turn.mark);
    run(200, 50);
    expect(angle()).toBe(180);
    const chart = screen.getByRole("img", { name: X.view_marks });
    expect(within(chart).getAllByTestId("toward")).toHaveLength(1);
    expect(within(chart).getAllByTestId("away")).toHaveLength(1);
  });

  it("reads marks given by hand, and says how sure they are from three each way on", async () => {
    renderWithProviders(<UpsidedownfacePage />);
    await view();
    const markAt = (at: number) => {
      faceTo(at);
      press(X.turn.mark);
    };
    markAt(84);
    expect(status()).toBe(plain(S.other_way));
    markAt(104);
    expect(status()).toBe(fill(S.few, { toward: "84.0", away: "104.0" }));
    for (const at of [88, 108, 86, 106]) markAt(at);
    // Means 86 and 106, each with a variance of 4 over three marks.
    expect(status()).toBe(fill(S.later, { apart: "20.0", sure: "3.3" }));
    press(X.turn.erase);
    expect(status()).toBe(plain(S.idle));
    for (const at of [90, 92, 80, 94, 88, 91]) markAt(at);
    expect(status()).toBe(fill(S.unsure, { apart: "6.3", sure: "6.4" }));
    press(X.turn.erase);
    // The wrong way round, early on both ways: marked at 120° going up, turned on to 90°, marked at 100° going back.
    for (const more of [0, 1, 2]) {
      faceTo(170);
      markAt(120 + more);
      faceTo(90);
      markAt(100 + more);
    }
    expect(status()).toBe(fill(S.earlier, { apart: "20.0", sure: "1.6" }));
  });

  it("turns over the parts one chooses, and marks nothing in the face as drawn", async () => {
    renderWithProviders(<UpsidedownfacePage />);
    await view();
    const turned = () => [
      screen.getAllByTestId("eye")[0].getAttribute("transform")!.includes("rotate(180)"),
      screen.getByTestId("mouth").getAttribute("transform")!.includes("rotate(180)"),
    ];
    expect(turned()).toEqual([true, true]);
    pick(X.turn.part.eyes);
    expect(turned()).toEqual([true, false]);
    pick(X.turn.part.mouth);
    expect(turned()).toEqual([false, true]);
    pick(X.turn.part.none);
    expect(turned()).toEqual([false, false]);
    faceTo(60);
    expect(status()).toBe(plain(S.none));
    expect(screen.getByRole("button", { name: X.turn.mark })).toBeDisabled();
  });

  it("says what the late hand adds, at every kind of setting", async () => {
    renderWithProviders(<UpsidedownfacePage />);
    await view();
    const M = X.play.status;
    expect(modelStatus()).toBe(fill(M.both, { apart: "24.6", hand: "9.6" }));
    typeIn(`${X.play.overlap} (°)`, "0");
    expect(modelStatus()).toBe(fill(M.hand_only, { apart: "9.6" }));
    typeIn(`${X.play.delay} (s)`, "0");
    expect(modelStatus()).toBe(plain(M.nothing));
    typeIn(`${X.play.overlap} (°)`, "15");
    expect(modelStatus()).toBe(fill(M.real_only, { apart: "15.0" }));
  });

  it("sets up the model's cases and the face of 2014", async () => {
    renderWithProviders(<UpsidedownfacePage />);
    await view();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    expect(modelStatus()).toBe(fill(X.play.status.real_only, { apart: "15.0" }));
    act(() => fireEvent.click(buttons[4]));
    expect(angle()).toBe(0);
    act(() => fireEvent.click(buttons[5]));
    expect(angle()).toBe(180);
  });

  it("previews the turning, no controls", async () => {
    renderWithProviders(<UpsidedownfacePreview paused />);
    expect(await view()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

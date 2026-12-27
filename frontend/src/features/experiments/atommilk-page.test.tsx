/**
 * The page of the milked atoms against the engine's defaults (`src/test/experiments.ts`): the drawings, every equation explained;
 * the status at each kind of moment; milked by hand, by the clock and on faked frames to the week's end; a check case's "Set it
 * up"; the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { AtommilkPage, AtommilkPreview } from "./atommilk-page";

const X = E.atommilk;
const S = X.play.status;
/** Hard spaces as plain ones: the page's text and the locale's are compared alike. */
const plain = (words: string | null) => (words ?? "").replace(/\u00a0/g, " ");
const page = () => plain(document.body.textContent);
/** A sentence of the locale with its figures in. */
const filled = (words: string, values: Record<string, string>) =>
  plain(Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), words));
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const typeIn = (label: string, value: string) => {
  const field = () => screen.getByRole<HTMLInputElement>("textbox", { name: `${label} (h)` });
  act(() => fireEvent.change(field(), { target: { value } }));
  act(() => fireEvent.blur(field()));
};
const cow = () => screen.findByRole("img", { name: X.view_cow });
/** A dot for every portion taken stands in the week's drawing. */
const portions = () => screen.getByRole("img", { name: X.view_week }).querySelectorAll("circle").length;

/** Frames taken by hand: each lets 50 ms pass, 0.15 h of the week; the first one only sets the clock. */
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

describe("milking atoms", () => {
  it("draws the cow, the week and the trick, every equation explained, six hours after a milking", async () => {
    renderWithProviders(<AtommilkPage />);
    await cow();
    for (const name of [X.view_week, X.view_growth]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Two in the model, two in how it is computed, one in the trick, six check cases.
    expect(legends()).toHaveLength(11);
    expect(page()).toContain(filled(S.since_milking, { hours: "6.0" }));
    expect(page()).toContain(filled(S.growing, { p: "61", left: "16.8" }));
    expect(portions()).toBe(1);
  });

  it("tells every kind of moment", async () => {
    renderWithProviders(<AtommilkPage />);
    await cow();
    typeIn(X.play.every, "0");
    typeIn(X.play.hours, "0");
    expect(page()).toContain(plain(S.start));
    expect(screen.getByRole("button", { name: X.play.milk })).toBeDisabled();
    typeIn(X.play.hours, "23");
    expect(page()).toContain(filled(S.since_start, { hours: "23.0" }));
    expect(page()).toContain(plain(S.full));
    typeIn(X.play.hours, "72");
    expect(page()).toContain(filled(S.past, { p: "66" }));
    typeIn(X.play.every, "24");
    expect(page()).toContain(filled(S.milked, { portion: "41.6" }));
    expect(portions()).toBe(3);
  });

  it("is milked by hand and starts afresh", async () => {
    renderWithProviders(<AtommilkPage />);
    await cow();
    typeIn(X.play.every, "0");
    typeIn(X.play.hours, "24");
    press(X.play.milk);
    expect(page()).toContain(filled(S.milked, { portion: "68.8" }));
    typeIn(X.play.hours, "30");
    expect(page()).toContain(filled(S.since_milking, { hours: "6.0" }));
  });

  it("runs to the week's end, seven portions, and rests there", async () => {
    const pass = fakeFrames();
    renderWithProviders(<AtommilkPage />);
    await cow();
    typeIn(X.play.hours, "165");
    press("Run");
    pass(30);
    expect(page()).toContain(filled(S.milked, { portion: "15.1" }));
    expect(portions()).toBe(7);
  }, 60_000);

  it("sets up two milkings a day", async () => {
    renderWithProviders(<AtommilkPage />);
    await cow();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[5]));
    expect(portions()).toBe(2);
    expect(page()).toContain(filled(S.milked, { portion: "53.6" }));
  });

  it("previews the cow, no controls", async () => {
    renderWithProviders(<AtommilkPreview paused />);
    expect(await cow()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

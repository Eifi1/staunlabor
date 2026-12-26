/**
 * The page about storing wind as hydrogen against the engine's defaults (`src/test/experiments.ts`): the drawings, every equation
 * explained; the three kilowatt-hours on faked frames; the two tasks and a number typed; a check case's "Set it up"; the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { HydrogenstorePage, HydrogenstorePreview } from "./hydrogenstore-page";

const X = E.hydrogenstore;
const S = X.play.status;
/** Hard spaces as plain ones: the page's text and the locale's are compared alike. */
const plain = (words: string | null) => (words ?? "").replace(/\u00a0/g, " ");
const page = () => plain(document.body.textContent);
/** A sentence of the locale with its figures in. */
const filled = (words: string, values: Record<string, string>) =>
  plain(Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), words));
const press = (name: string | RegExp) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const field = (name: string) => screen.getByRole<HTMLInputElement>("textbox", { name });
const typeIn = (name: string, value: string) => {
  act(() => fireEvent.change(field(name), { target: { value } }));
  act(() => fireEvent.blur(field(name)));
};
const way = () => screen.findByRole("img", { name: X.view_way });
const reached = () => Number(screen.getByTestId("reached").getAttribute("height"));

/** Frames taken by hand: each lets 50 ms pass, a two-hundredth of the way. */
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

describe("the detour over hydrogen", () => {
  it("draws the way, the costs and the two comparisons, every equation explained", async () => {
    renderWithProviders(<HydrogenstorePage />);
    expect(await way()).toBeInTheDocument();
    for (const name of [X.view_cost, X.view_back, X.view_build])
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Three in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    expect(page()).toContain(filled(S.done, { back: "0.93", share: "31" }));
    expect(page()).toContain(filled(X.verdict.lake, { ct: "10" }));
    expect(page()).toContain(filled(X.verdict.from, { hours: "114" }));
    expect(page()).toContain(filled(X.verdict.pressed, { battery: "365", lake: "365", hydrogen: "208" }));
  });

  it("sends the three kilowatt-hours through once, and stops at the socket", async () => {
    const pass = fakeFrames();
    renderWithProviders(<HydrogenstorePage />);
    await way();
    const whole = reached();
    press("Start");
    pass(20);
    expect(reached()).toBeLessThan(whole / 2);
    expect(page()).toContain(plain(S.in));
    pass(60);
    expect(page()).toContain(filled(S.stored, { hydrogen: "1.91", grams: "49" }));
    pass(40);
    expect(page()).toContain(plain(S.out));
    pass(90);
    expect(reached()).toBe(whole);
    expect(page()).toContain(filled(S.done, { back: "0.93", share: "31" }));
  }, 60_000);

  it("finds hydrogen the cheapest for a long lull, and the reservoir again every night", async () => {
    renderWithProviders(<HydrogenstorePage />);
    await way();
    press(X.play.lull);
    expect(field(`${X.play.hours} (h)`).value).toBe("336");
    expect(page()).toContain(filled(X.verdict.hydrogen, { ct: "75" }));
    expect(page()).toContain(filled(X.verdict.from, { hours: "16" }));
    press(X.play.night);
    expect(page()).toContain(filled(X.verdict.lake, { ct: "10" }));
  });

  it("follows a step typed in, and says so when hydrogen never pays", async () => {
    renderWithProviders(<HydrogenstorePage />);
    await way();
    typeIn(`${X.play.squeeze_kwh_kg} (kWh/kg)`, "0");
    expect(page()).toContain(filled(S.done, { back: "1.02", share: "34" }));
    typeIn(`${X.play.squeeze_kwh_kg} (kWh/kg)`, "14");
    typeIn(`${X.play.electrolyser} (%)`, "50");
    typeIn(`${X.play.cell} (%)`, "30");
    typeIn(`${X.play.electronics} (%)`, "90");
    typeIn(`${X.play.price_ct} (ct/kWh)`, "20");
    expect(page()).toContain(plain(X.verdict.never));
  });

  it("sets up the Royal Society's two steps from their check case", async () => {
    renderWithProviders(<HydrogenstorePage />);
    await way();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[2]));
    expect(Number(field(`${X.play.electrolyser} (%)`).value)).toBe(74);
    expect(page()).toContain(filled(S.done, { back: "1.22", share: "41" }));
  });

  it("previews the stream, no controls", async () => {
    renderWithProviders(<HydrogenstorePreview paused />);
    expect(await way()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

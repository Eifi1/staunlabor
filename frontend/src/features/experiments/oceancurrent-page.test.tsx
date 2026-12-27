/**
 * The page of two states of one ocean against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; the current stopping as fresh water is added,
 * still down as some is taken away, back again with little; the sea without the exchange; the years on faked frames; the
 * check cases' "Set it up"; and the preview.
 *
 * Read for a reader who asked for reduced motion, for whom a slider leads straight to the new rest, but for the one
 * test that lets the years pass.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { OceancurrentPage, OceancurrentPreview } from "./oceancurrent-page";

const X = E.oceancurrent;
const S = X.play.status;
const FRESH = `${X.play.fresh} (Sv)`;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
/** The kit's stat tiles have status regions of their own, so all of them are read together. */
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent)
    .join(" ");
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
/** Types `value` into a slider's number. */
const typeIn = (name: string, value: string) => {
  const box = screen.getByRole("textbox", { name });
  act(() => fireEvent.change(box, { target: { value } }));
  act(() => fireEvent.blur(box));
};
const scene = () => screen.findByRole("img", { name: X.view_scene });
/** jsdom has no matchMedia; here it answers as the browser of a reader who did or did not ask for reduced motion. */
const motion = (reduced: boolean) =>
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: reduced && query === "(prefers-reduced-motion: reduce)",
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  }));

beforeEach(() => {
  mockExperiments();
  motion(true);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("two states of one ocean", () => {
  it("draws the sea, its states and the balance, every equation explained, the current running", async () => {
    renderWithProviders(<OceancurrentPage />);
    await scene();
    for (const name of [X.view_states, X.view_balance]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Three in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(10);
    expect(status()).toContain(fill(S.running_only, { flow: "18.0" }));
    expect((await scene()).textContent).toContain("18.0 Sv");
  });

  it("stops past the end, stays down on the way back and returns with little fresh water", async () => {
    renderWithProviders(<OceancurrentPage />);
    await scene();
    typeIn(FRESH, "0.6");
    expect(status()).toContain(fill(S.running_two, { flow: "14.3", other: "−1.6" }));
    typeIn(FRESH, "0.81");
    expect(status()).toContain(fill(S.stopped_only, { flow: "−2.8" }));
    typeIn(FRESH, "0.6");
    expect(status()).toContain(fill(S.stopped_two, { flow: "−1.6", other: "14.3" }));
    typeIn(FRESH, "0.36");
    expect(status()).toContain(S.running_only.split("{{flow}}")[0]);
  });

  it("without the exchange never returns while any fresh water arrives", async () => {
    renderWithProviders(<OceancurrentPage />);
    await scene();
    typeIn(`${X.play.mixing} (Sv)`, "0");
    typeIn(FRESH, "0.62");
    typeIn(FRESH, "0.01");
    expect(status()).toContain(S.stopped_two.split("{{flow}}")[0]);
  });

  it("lets the years pass: under too much fresh water the current is on its way down, then gone", async () => {
    motion(false);
    // The frames are taken by hand: each call lets 50 ms pass.
    let now = 0;
    let waiting: FrameRequestCallback[] = [];
    vi.stubGlobal("requestAnimationFrame", (call: FrameRequestCallback) => waiting.push(call));
    vi.stubGlobal("cancelAnimationFrame", () => {});
    const pass = (frames: number) => {
      for (let k = 0; k < frames; k += 1) {
        const calls = waiting;
        waiting = [];
        now += 50;
        act(() => calls.forEach((call) => call(now)));
      }
    };
    renderWithProviders(<OceancurrentPage />);
    await scene();
    typeIn(FRESH, "1");
    pass(4);
    expect(status()).toContain(S.moving.split("{{flow}}")[0]);
    pass(100);
    expect(status()).toContain(S.stopped_only.split("{{flow}}")[0]);
    pick(X.play.steer_less);
    pass(40);
    // Two seconds at 600 years each take away 0.06 Sv, 0.05 in a thousand years.
    expect(Number.parseFloat(sliderText(X.play.fresh) ?? "")).toBeLessThan(0.97);
    // In the field the fresh water stands still, so it does not type over the reader.
    act(() => fireEvent.focus(screen.getByRole("textbox", { name: FRESH })));
    expect(screen.getByRole("radio", { name: X.play.steer_hold })).toBeChecked();
  });

  it("sets up the other state and the page's own tipping point from its check cases", async () => {
    renderWithProviders(<OceancurrentPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    expect(sliderText(X.play.mixing)).toMatch(/^0/);
    expect(status()).toContain(fill(S.stopped_two, { flow: "−1.9", other: "17.7" }));
    act(() => fireEvent.click(buttons[4]));
    expect(status()).toContain(fill(S.running_two, { flow: "14.3", other: "−1.6" }));
  });

  it("previews the sea, no controls", async () => {
    renderWithProviders(<OceancurrentPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

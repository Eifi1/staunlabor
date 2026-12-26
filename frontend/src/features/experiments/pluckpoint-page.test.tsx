/**
 * The plucked and touched string's page against the engine's defaults (`src/test/experiments.ts`): the drawings, every equation
 * explained; plucked in the middle, every second partial missing; the finger there, and silence; the octave and the twelfth
 * elsewhere; a place off every node; the finger lifted and the string died away, on faked frames; the check cases' "Set it up";
 * no sound in the test's browser; and the preview.
 *
 * The pages run for a reader who asked for reduced motion, so nothing moves until a button is pressed.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { PluckpointPage, PluckpointPreview } from "./pluckpoint-page";
import { useTried } from "./tried";

const X = E.pluckpoint;
const P = X.play;
const S = P.status;
const EVEN = "2, 4, 6, 8, 10, 12, 14, 16";
const fill = (line: string, values: Record<string, string> = {}) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const lines = () => screen.getAllByRole("status").map((element) => element.textContent);
const says = (line: string, values?: Record<string, string>) =>
  waitFor(() => expect(lines()).toContain(fill(line, values)));
const scene = () => screen.findByRole("img", { name: X.view.string });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
/** The two rows of buttons have the same words, the pluck's first. */
const pick = (which: "pluck" | "finger", name: string) =>
  act(() => fireEvent.click(screen.getAllByRole("radio", { name })[which === "pluck" ? 0 : 1]));
const type = (label: string, value: string) => {
  const field = screen.getByRole("textbox", { name: `${label} (%)` });
  fireEvent.change(field, { target: { value } });
  fireEvent.blur(field);
};
/** Lets so many seconds pass on faked frames, a tenth of a second at a time. */
const pass = (seconds: number) => {
  for (let i = 0; i < seconds * 10; i += 1) act(() => vi.advanceTimersByTime(100));
};

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: query === "(prefers-reduced-motion: reduce)",
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  }));
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("the string plucked and touched", () => {
  it("draws the string, its partials and the trick, every equation explained, plucked in the middle at first", async () => {
    renderWithProviders(<PluckpointPage />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view.partials })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view.mirror })).toBeInTheDocument();
    // Four in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    await says(S.missing, { pluck: "1/2", hz: "110", gone: EVEN });
  });

  it("falls silent under a finger where it was plucked, and keeps the octave when plucked elsewhere", async () => {
    renderWithProviders(<PluckpointPage />);
    await scene();
    press(P.finger_on);
    await says(S.silent, { pluck: "1/2", touch: "1/2" });
    pick("pluck", "1/4");
    await says(S.left, { touch: "1/2", left: "2, 6, 10, 14", tone: "220" });
    pick("finger", "1/3");
    await says(S.left, { touch: "1/3", left: "3, 6, 9, 15", tone: "330" });
    expect(screen.getByRole("button", { name: P.finger_off })).toBeInTheDocument();
  });

  it("tells a place off every node, one that leaves a single partial, and a pluck that leaves out none", async () => {
    renderWithProviders(<PluckpointPage />);
    await scene();
    type(P.pluck_at, "5");
    await waitFor(() => expect(lines().some((line) => line?.includes("5.0"))).toBe(true));
    press(P.finger_on);
    type(P.touch_at, "34.2");
    await waitFor(() => expect(lines().some((line) => line?.startsWith("At 34.2"))).toBe(true));
    type(P.touch_at, "10");
    await says(S.left_one, { touch: "1/10", left: "10", tone: "1,100" });
  });

  it(
    "keeps what the finger took when it is lifted, and tells when the string has died away",
    { timeout: 60_000 },
    async () => {
      renderWithProviders(<PluckpointPage />);
      await scene();
      vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance"] });
      press(P.finger_on);
      pass(1);
      press(P.finger_off);
      expect(lines()).toContain(S.lifted);
      // The string is followed for eight seconds; it stops as soon as the page says so.
      for (let i = 0; i < 30 && !lines().includes(S.ended); i += 1) pass(2);
      expect(lines()).toContain(S.ended);
      vi.useRealTimers();
      press(P.pluck);
      await says(S.missing, { pluck: "1/2", hz: "110", gone: EVEN });
    },
  );

  it("sets up the check cases, and has no sound where the browser has none", async () => {
    renderWithProviders(<PluckpointPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    await says(S.left, { touch: "1/4", left: "4, 8, 16", tone: "440" });
    act(() => fireEvent.click(buttons[1]));
    await says(S.silent, { pluck: "1/3", touch: "1/3" });
    expect(screen.getByRole("switch", { name: E.play.sound })).toBeDisabled();
  });

  it("previews the string alone, no controls", async () => {
    renderWithProviders(<PluckpointPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

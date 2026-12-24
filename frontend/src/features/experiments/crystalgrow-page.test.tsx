/**
 * The page of the grain in the brine against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; the grain growing until the
 * salt is out, and a smaller one vanishing; a brine too salty to wait and a drop's milligrams; the
 * check cases' "Set it up"; and the preview. Frames are stepped by hand.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { CrystalgrowPage, CrystalgrowPreview } from "./crystalgrow-page";

const C = E.crystalgrow;
const S = C.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const says = (text: string) =>
  waitFor(() => expect(screen.getAllByRole("status").map((element) => element.textContent)).toContain(text));
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const grain = () => screen.findByRole("img", { name: C.view_grain });
/** Types a value into a slider's number box, as a reader does on a logarithmic track. */
const typeIn = (name: string, value: string, unit: string) => {
  const box = screen.getByRole("textbox", { name: `${name} (${unit})` });
  act(() => fireEvent.change(box, { target: { value } }));
  act(() => fireEvent.blur(box));
};

/** Steps the browser's frames by hand: `run(s)` plays `s` seconds, twenty frames each (the kit takes at most 50 ms a frame). */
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
    for (let i = 0; i < Math.round(20 * seconds); i += 1) {
      act(() => {
        const callback = next;
        next = null;
        now += 50;
        callback?.(now);
      });
    }
  };
}

beforeEach(() => {
  mockExperiments();
  // Nothing moves by itself: the reader starts it.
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
  vi.unstubAllGlobals();
});

describe("clear until the first grain falls", () => {
  it("draws the grain, the hill and the waiting times, every equation explained", async () => {
    renderWithProviders(<CrystalgrowPage />);
    expect(await grain()).toBeInTheDocument();
    for (const name of [C.view_hill, C.view_wait]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Four in the model, one in how it is computed, five check cases.
    expect(legends()).toHaveLength(10);
    await says(fill(S.start, { times: "1.40", seed: "2.00", critical: "1.37" }));
    expect(screen.getByText(fill(C.scene.out, { percent: "0" }))).toBeInTheDocument();
  });

  it("vanishes a grain that is too small and grows a larger one until the surplus is out", async () => {
    const run = frames();
    renderWithProviders(<CrystalgrowPage />);
    await grain();
    press(C.play.smaller);
    run(5);
    await says(fill(S.gone, { critical: "1.37" }));
    expect(screen.getByText(fill(C.scene.grain, { r: "0.00" }))).toBeInTheDocument();
    press(C.play.larger);
    run(12);
    await says(fill(S.grown, { salt: "144 g" }));
    expect(screen.getByText(fill(C.scene.out, { percent: "100" }))).toBeInTheDocument();
    expect(screen.getByText(fill(C.scene.dissolved, { times: "1.00" }))).toBeInTheDocument();
  });

  it("says when a brine is too salty to stay clear for an hour, and sets the grain back for another brine", async () => {
    renderWithProviders(<CrystalgrowPage />);
    await grain();
    setSlider(C.play.times, "1.7");
    await says(`${fill(S.start, { times: "1.70", seed: "2.00", critical: "0.87" })} ${S.soon}`);
    // A drop of a microlitre waits a million times as long: over an hour again.
    typeIn(C.play.water, "0.001", "ml");
    await says(fill(S.start, { times: "1.70", seed: "2.00", critical: "0.87" }));
  });

  it("sets up the check cases, the grain just fallen in", async () => {
    renderWithProviders(<CrystalgrowPage />);
    await grain();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(5);
    act(() => fireEvent.click(buttons[0]));
    await waitFor(() => expect(sliderText(C.play.times)).toMatch(/^1\.60/));
    await says(fill(S.start, { times: "1.60", seed: "1.00", critical: "0.98" }));
    act(() => fireEvent.click(buttons[4]));
    await says(fill(S.start, { times: "1.40", seed: "2.00", critical: "1.37" }));
  });

  it("previews the grain, no controls", async () => {
    renderWithProviders(<CrystalgrowPreview paused />);
    expect(await grain()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

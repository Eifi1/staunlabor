/**
 * The page of the lemon on the apple against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; the vitamin holding the brown
 * off and then used up; lemon, vitamin alone and nothing at all; another apple; the check cases'
 * "Set it up"; and the preview. Frames are stepped by hand.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { BrowningPage, BrowningPreview } from "./browning-page";

const B = E.browning;
const S = B.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const says = (text: string) =>
  waitFor(() => expect(screen.getAllByRole("status").map((element) => element.textContent)).toContain(text));
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const bowls = () => screen.findByRole("img", { name: B.view_bowls });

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

describe("lemon on the apple", () => {
  it("draws the bowls and the charts, every equation explained", async () => {
    renderWithProviders(<BrowningPage />);
    expect(await bowls()).toBeInTheDocument();
    for (const name of [B.view_chart, B.view_helpers, B.view_activity]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // Four in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    await says(fill(S.start, { hold: "20", speed: "0.58" }));
    expect(screen.getByText(fill(B.scene.left, { left: "100" }))).toBeInTheDocument();
  });

  it("stays pale while there is vitamin C, then browns", async () => {
    renderWithProviders(<BrowningPage />);
    await bowls();
    setSlider(B.play.minutes, "10");
    await says(fill(S.holding, { left: "49" }));
    expect(screen.getByText(fill(B.scene.shade, { shade: "0.0" }))).toBeInTheDocument();
    setSlider(B.play.minutes, "30");
    await says(fill(S.brown, { hold: "20", speed: "0.58" }));
    expect(screen.getByText(fill(B.scene.shade, { shade: "3.2" }))).toBeInTheDocument();
    expect(screen.getByText(fill(B.scene.shade, { shade: "11.9" }))).toBeInTheDocument();
  });

  it("mixes lemon or vitamin C alone and runs from the start", async () => {
    const run = frames();
    renderWithProviders(<BrowningPage />);
    await bowls();
    press(B.play.only_vitamin);
    run(1);
    expect(sliderText(B.play.powder)).toMatch(/^50/);
    expect(sliderText(B.play.juice)).toMatch(/^0/);
    run(35);
    await says(fill(S.brown, { hold: "72", speed: "0.99" }));
    expect(sliderText(B.play.minutes)).toMatch(/^120/);
    press(B.play.lemon);
    run(1);
    expect(sliderText(B.play.juice)).toMatch(/^20/);
    expect(sliderText(B.play.powder)).toMatch(/^0/);
  });

  it("with nothing added says when the apple is half brown, for each kind", async () => {
    renderWithProviders(<BrowningPage />);
    await bowls();
    setSlider(B.play.juice, "0");
    await says(fill(S.bare, { half: "26" }));
    expect(screen.queryByText(fill(B.scene.left, { left: "0" }))).not.toBeInTheDocument();
    act(() => fireEvent.change(screen.getByRole("combobox", { name: B.play.apple }), { target: { value: "fuji" } }));
    await says(fill(S.bare, { half: "2.7" }));
  });

  it("sets up the check cases", async () => {
    renderWithProviders(<BrowningPage />);
    await bowls();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[4]));
    await says(fill(S.start, { hold: "11", speed: "1.04" }));
    act(() => fireEvent.click(buttons[5]));
    await says(fill(S.brown, { hold: "20", speed: "0.58" }));
  });

  it("previews the bowls, no controls", async () => {
    renderWithProviders(<BrowningPreview paused />);
    expect(await bowls()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

/**
 * The page of green below, red above against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the two drawings, every equation explained; the atoms at the height looked at; the electrons
 * slow, fast and both, and where each colour is brightest; the electrons stopped, by the clock and for a reader who asked
 * for reduced motion; the check cases' "Set it up"; and the preview. Frames are stepped by hand.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { AuroraPage, AuroraPreview } from "./aurora-page";

const T = E.aurora;
const S = T.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const status = () => document.querySelector("p[role=status]")?.textContent ?? "";
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const scene = () => screen.findByRole("img", { name: T.view_scene });
/** A tile's text: its label and its number. */
const tile = (label: string) => screen.getByText(label).closest(".\\@container")?.textContent ?? "";

const LOW = fill(S.wait, { km: "110", green: "30 s", red: "16 ms", green_share: "98 %", red_share: "0.012 %" });

/** Steps the browser's frames by hand: `run(n)` plays `n` frames, 20 ms each. */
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
        now += 20;
        callback?.(now);
      });
    }
  };
}

/** A reader's browser who asked for reduced motion; jsdom has no matchMedia. */
const stillReader = () =>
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

beforeEach(() => {
  mockExperiments();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("green below, red above", () => {
  it("draws the sky and the trick, every equation explained, and looks at 110 km first", async () => {
    renderWithProviders(<AuroraPage />);
    await scene();
    expect(screen.getByRole("img", { name: T.view_chart })).toBeInTheDocument();
    // Four in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    expect(status()).toBe(LOW);
    expect(screen.getByText(fill(T.scene.green, { n: "98" }))).toBeInTheDocument();
    expect(screen.getByText(fill(T.scene.red, { n: "0" }))).toBeInTheDocument();
    expect(tile(T.play.green_peak)).toContain("114");
    expect(tile(T.play.red_peak)).toContain("285");
  });

  it("shows more than half the red atoms shining at 300 km", async () => {
    renderWithProviders(<AuroraPage />);
    await scene();
    setSlider(T.play.height, "300");
    await waitFor(() => expect(screen.getByText(fill(T.scene.red, { n: "56" }))).toBeInTheDocument());
    expect(screen.getByText(fill(T.scene.green, { n: "100" }))).toBeInTheDocument();
    expect(status()).toBe(
      fill(S.wait, { km: "300", green: "16 h", red: "167 s", green_share: "> 99.9 %", red_share: "56 %" }),
    );
  });

  it("moves the green with the electrons, and leaves the fast ones' slider alone where only slow ones come", async () => {
    renderWithProviders(<AuroraPage />);
    await scene();
    pick(T.play.beams.slow);
    await waitFor(() => expect(tile(T.play.green_peak)).toContain("219"));
    expect(screen.getByRole("slider", { name: T.play.fast })).toBeDisabled();
    pick(T.play.beams.fast);
    await waitFor(() => expect(tile(T.play.red_peak)).toContain("248"));
    setSlider(T.play.fast, "20");
    await waitFor(() => expect(tile(T.play.green_peak)).toContain("99"));
  });

  it("lets the lights go out by the clock once the electrons stop, and lights them again", async () => {
    renderWithProviders(<AuroraPage />);
    await scene();
    const run = frames();
    press(T.play.stop);
    run(60);
    const seconds = parseFloat(sliderText(T.play.off) ?? "");
    expect(seconds).toBeGreaterThan(0.9);
    expect(seconds).toBeLessThan(1.3);
    expect(status()).toContain("after the stop");
    press(T.play.again);
    expect(status()).toBe(LOW);
    run(10);
    expect(status()).toBe(LOW);
  });

  it("goes straight to two seconds after the stop for a reader who asked for reduced motion", async () => {
    stillReader();
    renderWithProviders(<AuroraPage />);
    await scene();
    press(T.play.stop);
    expect(status()).toBe(`${LOW} ${fill(S.off, { s: "2", green: "7.9 %", red: "< 0.01 %" })}`);
    setSlider(T.play.off, "0");
    await waitFor(() => expect(status()).toBe(LOW));
  });

  it("sets up the check cases", async () => {
    renderWithProviders(<AuroraPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    await waitFor(() => expect(sliderText(T.play.height)).toMatch(/^250\b/));
    expect(status()).toContain("48 s");
    act(() => fireEvent.click(buttons[5]));
    await waitFor(() => expect(tile(T.play.pairs)).toContain("28.7"));
  });

  it("previews the sky, no controls", async () => {
    renderWithProviders(<AuroraPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

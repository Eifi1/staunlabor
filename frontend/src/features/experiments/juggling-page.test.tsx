/**
 * The juggler's page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the drawings, every
 * equation explained, three balls at first; five go four times as high; a row of one's own; a row that crashes and one that finds a
 * ball where the hand should be empty; the run from the first throw to a crash; a check case's "Set it up"; and the preview.
 *
 * It is read for a reader who asked for reduced motion, for whom the balls stand still, so no frame has to be waited for.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { JugglingPage, JugglingPreview } from "./juggling-page";

const X = E.juggling;
const P = X.play;
/** A line of the catalogue with its values in. */
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent)
    .join(" ");
const scene = () => screen.findByRole("img", { name: X.view_scene });
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const type = (row: string) =>
  act(() => fireEvent.change(screen.getByRole("textbox", { name: P.own }), { target: { value: row } }));
const works = (balls: string, top: string, height: string) => fill(P.status.works, { balls, top, height });

beforeEach(() => {
  mockExperiments();
  // jsdom has no matchMedia; here it answers as a reader's browser who asked for reduced motion.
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

describe("more balls than hands", () => {
  it("opens on three balls, three drawings, every equation explained", async () => {
    renderWithProviders(<JugglingPage />);
    await scene();
    for (const name of [X.view_ladder, X.view_chart]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Five in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(13);
    expect(status()).toContain(works("3", "3", "20"));
  });

  it("throws five balls four times as high, and as high as three with hands twice as fast", async () => {
    renderWithProviders(<JugglingPage />);
    await scene();
    pick("5");
    expect(status()).toContain(works("5", "5", "78"));
    setSlider(P.rate, 5);
    expect(status()).toContain(works("5", "5", "20"));
  });

  it("takes a row of the reader's own, digits only, and keeps the last one while the field is empty", async () => {
    renderWithProviders(<JugglingPage />);
    await scene();
    type("5a34");
    expect(screen.getByRole("textbox", { name: P.own })).toHaveValue("534");
    expect(status()).toContain(works("4", "5", "78"));
    type("");
    expect(screen.getByRole("textbox", { name: P.own })).toHaveValue("");
    expect(status()).toContain(works("4", "5", "78"));
    type("2");
    expect(status()).toContain(fill(P.status.low, { balls: "2" }));
    type("0");
    expect(status()).toContain(P.status.none);
  });

  it("says where a row crashes, and where a ball meets a hand that should be empty", async () => {
    renderWithProviders(<JugglingPage />);
    await scene();
    pick("543");
    expect(status()).toContain(fill(P.status.crash, { beat: "5", landing: "3" }));
    expect(screen.getByRole("slider", { name: P.at })).toHaveAttribute("max", "4");
    type("30");
    expect(status()).toContain(fill(P.status.gap, { beat: "3" }));
  });

  it("runs from the first throw until the row crashes, and stops there", async () => {
    vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance"] });
    try {
      renderWithProviders(<JugglingPage />);
      await scene();
      pick("543");
      act(() => fireEvent.click(screen.getByRole("button", { name: "Start" })));
      // The crash comes after four beats, 0.8 s.
      for (let k = 0; k < 20; k += 1) act(() => void vi.advanceTimersByTime(16));
      expect(Number.parseFloat(sliderText(P.at) ?? "")).toBeLessThan(4);
      for (let k = 0; k < 60; k += 1) act(() => void vi.advanceTimersByTime(16));
      expect(sliderText(P.at)).toMatch(/^4\.0/);
    } finally {
      vi.useRealTimers();
    }
  });

  it("sets up five balls held for two thirds of the time", async () => {
    renderWithProviders(<JugglingPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    expect(sliderText(P.dwell)).toMatch(/^67/);
    expect(status()).toContain(works("5", "5", "66"));
  });

  it("previews five balls, no controls", async () => {
    renderWithProviders(<JugglingPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

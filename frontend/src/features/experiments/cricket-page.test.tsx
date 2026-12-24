/**
 * The cricket thermometer's page against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained, the sound off; the count run on
 * faked frames; the check cases' "Set it up", read already counted, as for a reader who asked for
 * reduced motion; a cricket the recipe does not suit; silence in the cold; an unknown evening that
 * keeps its temperature until it is counted or shown; the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { CricketPage, CricketPreview } from "./cricket-page";

const X = E.cricket;
const P = X.play;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const scene = () => screen.findByRole("img", { name: X.view_scene });
/** The status line says so; the page has other elements of that role. */
const says = (text: string) => {
  const lines = screen.getAllByRole("status").map((element) => element.textContent ?? "");
  expect(
    lines.some((line) => line.includes(text)),
    `${text} in ${lines.join(" | ")}`,
  ).toBe(true);
};
const setUp = async (index: number) => {
  const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
  expect(buttons).toHaveLength(6);
  act(() => fireEvent.click(buttons[index]));
};

/** Steps the browser's frames by hand: `run(s)` plays `s` seconds, twenty frames each:
 *  a longer frame the kit counts as a twentieth of a second only. */
function frames() {
  let clock = 0;
  let waiting = new Map<number, FrameRequestCallback>();
  let next = 0;
  vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => {
    waiting.set(++next, callback);
    return next;
  });
  vi.stubGlobal("cancelAnimationFrame", (id: number) => waiting.delete(id));
  return (seconds: number) => {
    for (let i = 0; i < Math.round(seconds * 20); i++) {
      clock += 50;
      const due = waiting;
      waiting = new Map();
      act(() => due.forEach((callback) => callback(clock)));
    }
  };
}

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
  vi.restoreAllMocks();
});

describe("the thermometer that chirps", () => {
  it("draws the cricket, the lines and the recipe, every equation explained, silent and waiting", async () => {
    renderWithProviders(<CricketPage />);
    await scene();
    expect(screen.getByRole("img", { name: X.view_chart })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_recipe })).toBeInTheDocument();
    // Three in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    says(fill(P.status.ready, { s: "7" }));
    expect(screen.getByRole("switch", { name: E.play.sound })).not.toBeChecked();
    expect(sliderText(P.temp)).toMatch(/^20\.0/);
  });

  it("reads Dolbear's 65 °F from 25 chirps, set up from the first check case", async () => {
    renderWithProviders(<CricketPage />);
    await scene();
    await setUp(0);
    const reading = fill(P.in_f, { f: "65", c: "18.3" });
    const said = fill(P.status.done, { count: "25", add: "40", reading, temp: "16.9" });
    says(said);
    expect(screen.getByText(P.who.dolbear)).toBeInTheDocument();
  });

  it("says that the recipe does not suit Riley's cricket", async () => {
    renderWithProviders(<CricketPage />);
    await scene();
    await setUp(4);
    says(P.status.wrong);
  });

  it("says that Walker's line is only drawn on in the cool, and gives his spread for his own cricket alone", async () => {
    renderWithProviders(<CricketPage />);
    await scene();
    expect(screen.getByText(P.spread_tile)).toBeInTheDocument();
    await setUp(0);
    says(P.status.below);
    await setUp(4);
    expect(screen.queryByText(P.spread_tile)).not.toBeInTheDocument();
  });

  it("has nothing to read in the cold", async () => {
    renderWithProviders(<CricketPage />);
    await scene();
    setSlider(P.temp, "6");
    says(fill(P.status.silent, { temp: "6.0" }));
  });

  it("keeps an unknown evening's temperature to itself until it is counted, on faked frames", async () => {
    vi.spyOn(Math, "random").mockReturnValue(0.999);
    renderWithProviders(<CricketPage />);
    await scene();
    const run = frames();
    press(P.dice);
    expect(screen.getByText(P.hidden)).toBeInTheDocument();
    expect(screen.queryByRole("slider", { name: P.temp })).not.toBeInTheDocument();
    run(3);
    says(fill(P.status.counting, { s: "7" }));
    run(5);
    // 30 °C: 24 chirps in 7 s.
    const said = fill(P.status.done, { count: "24", add: "5", reading: "29 °C", temp: "30.0" });
    says(said);
    expect(sliderText(P.temp)).toMatch(/^30\.0/);
  });

  it("shows an unknown evening's thermometer when asked", async () => {
    vi.spyOn(Math, "random").mockReturnValue(0);
    renderWithProviders(<CricketPage />);
    await scene();
    frames();
    press(P.dice);
    press(P.show);
    expect(sliderText(P.temp)).toMatch(/^12\.0/);
  });

  it("previews the cricket, no controls", async () => {
    renderWithProviders(<CricketPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

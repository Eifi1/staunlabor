/**
 * The page of random parking against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the
 * drawings, every equation explained; the first street; close up; in painted bays, better and worse than chance; the shortest
 * street; a new draw; the empty street and the cars coming; a check case's "Set it up"; the preview.
 *
 * Read for a reader who asked for reduced motion, for whom the street is full at once, but where the cars come one by one.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { RandomparkingPage, RandomparkingPreview } from "./randomparking-page";
import { figures, park, type Setup } from "./simulate/randomparking";

const X = E.randomparking;
const S = X.play.status;
const START: Setup = { street: 40, way: "random", bay: 1.2, seed: 1958 };
const fill = (line: string, values: Record<string, string | number>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, String(value)), line);
const full = (setup: Setup) => {
  const cars = park(setup);
  return figures(setup, cars, cars.length);
};
/** The line for a full street of `setup`, parked at random. */
const atRandom = (setup: Setup) => {
  const { cars, covered, away, gaps } = full(setup);
  const group = (value: number) => value.toLocaleString("en-US");
  const gap = (Math.floor(gaps[0] * 100 + 1e-9) / 100).toFixed(2);
  return `${fill(S.so, { cars, covered: (100 * covered).toFixed(1) })} ${fill(S.full, { away: group(away), gap })}`;
};
const drawing = () => screen.findByRole("img", { name: X.view_street });
/** The page's own line among the status regions (the stat tiles have empty ones), its hard spaces kept. */
const says = (line: string) =>
  waitFor(() => expect(screen.getAllByRole("status").map((element) => element.textContent)).toContain(line));

/** jsdom has no matchMedia; here it answers as the browser of a reader who asked for reduced motion, or did not. */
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
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("the street that fills at random", () => {
  it("shows a full street with 28 cars of 40, every equation explained", async () => {
    renderWithProviders(<RandomparkingPage />);
    await drawing();
    for (const name of [X.view_gaps, X.view_filling]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // Two in the model, one in how it is computed, five check cases.
    expect(legends()).toHaveLength(8);
    await says(`${fill(S.so, { cars: 28, covered: "70.0" })} ${fill(S.full, { away: 214, gap: "0.94" })}`);
  });

  it("takes as many cars as the street is long once they close up", async () => {
    renderWithProviders(<RandomparkingPage />);
    await drawing();
    expect(screen.queryByRole("slider", { name: X.play.bay })).not.toBeInTheDocument();
    act(() => fireEvent.click(screen.getByRole("radio", { name: X.play.way_close })));
    await says(`${fill(S.so, { cars: 40, covered: "100.0" })} ${S.close_full}`);
  });

  it("compares painted bays with the average of chance", async () => {
    renderWithProviders(<RandomparkingPage />);
    await drawing();
    act(() => fireEvent.click(screen.getByRole("radio", { name: X.play.way_bays })));
    const average = fill(S.bays_full, { average: "29.7" });
    await says(`${fill(S.so, { cars: 33, covered: "82.5" })} ${average}`);
    setSlider(X.play.bay, 1.6);
    await says(`${fill(S.so, { cars: 25, covered: "62.5" })} ${average}`);
  });

  it("fills the shortest street with two cars, and draws a new one", async () => {
    vi.spyOn(Math, "random").mockReturnValue(0.5);
    renderWithProviders(<RandomparkingPage />);
    await drawing();
    setSlider(X.play.street, 3);
    await says(atRandom({ ...START, street: 3 }));
    expect(full({ ...START, street: 3 }).cars).toBe(2);
    act(() => fireEvent.click(screen.getByRole("button", { name: X.play.again })));
    await says(atRandom({ ...START, street: 3, seed: 2_147_483_648 }));
  });

  it("stays full at once for a reader without motion", async () => {
    renderWithProviders(<RandomparkingPage />);
    await drawing();
    for (const name of [PLAY.start, PLAY.restart]) {
      act(() => fireEvent.click(screen.getByRole("button", { name })));
      await says(atRandom(START));
    }
  });

  it("empties the street and lets the cars come until none fits", async () => {
    // Frames by hand, each a twentieth of a second.
    let frames: FrameRequestCallback[] = [];
    let now = 0;
    motion(false);
    vi.stubGlobal("requestAnimationFrame", (frame: FrameRequestCallback) => frames.push(frame));
    vi.stubGlobal("cancelAnimationFrame", () => {
      frames = [];
    });
    renderWithProviders(<RandomparkingPage />);
    await drawing();
    act(() => fireEvent.click(screen.getByRole("button", { name: PLAY.start })));
    await says(S.empty);
    // The street fills in eight seconds; however many frames the run loses at its start, after twelve it is full.
    for (let i = 0; i < 240; i += 1) {
      act(() => {
        now += 50;
        const due = frames;
        frames = [];
        due.forEach((frame) => frame(now));
      });
    }
    await says(atRandom(START));
  }, 180_000);

  it("sets up the street of three car lengths, and offers no button where nothing is to be set", async () => {
    renderWithProviders(<RandomparkingPage />);
    await drawing();
    act(() => fireEvent.click(screen.getByRole("radio", { name: X.play.way_close })));
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    // Five cases, the two on an endless street without a setting.
    expect(buttons).toHaveLength(3);
    act(() => fireEvent.click(buttons[1]));
    await waitFor(() => expect(sliderText(X.play.street)).toMatch(/^3\b/));
    await says(atRandom({ ...START, street: 3 }));
  });

  it("previews the street, no controls", async () => {
    renderWithProviders(<RandomparkingPreview paused />);
    expect(await drawing()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

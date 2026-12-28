/**
 * The shortest network's page against the engine's defaults (`src/test/experiments.ts`): the map and the chart, every equation explained; the film's
 * run to its rest; the crossings set by hand, too close and too far; the rectangle where the film stops at the longer network; the narrow one where
 * it parts the other way; the check cases' "Set it up"; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { ShortestnetPage, ShortestnetPreview } from "./shortestnet-page";

const X = E.shortestnet;
const S = X.play.status;
/** Without the hard spaces, and without the figure spaces that keep a running number's room. */
const plain = (text: string | null | undefined) =>
  (text ?? "").replaceAll(/[\u2007\u202f]/g, "").replaceAll("\u00a0", " ");
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The line beside the drawing: the kit's tiles have empty status regions of their own, so it is found by its words. */
const lines = () => screen.getAllByRole("status").map((element) => plain(element.textContent));
const says = (line: string, values: Record<string, string> = {}) =>
  waitFor(() => expect(lines()).toContain(plain(fill(line, values))));
const map = () => screen.findByRole("img", { name: X.view_map });
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const restart = () => act(() => fireEvent.click(screen.getByRole("button", { name: PLAY.restart })));
const setUp = async (index: number) => {
  const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
  expect(buttons).toHaveLength(6);
  act(() => fireEvent.click(buttons[index]));
};

/** Frames by hand, each a twentieth of a second: the page's loop counts no longer step. */
let frames: FrameRequestCallback[] = [];
let now = 0;
const passSeconds = (seconds: number) => {
  for (let i = 0; i < seconds * 20; i += 1) {
    act(() => {
      now += 50;
      const due = frames;
      frames = [];
      due.forEach((frame) => frame(now));
    });
  }
};

beforeEach(() => {
  mockExperiments();
  frames = [];
  now = 0;
  vi.stubGlobal("requestAnimationFrame", (frame: FrameRequestCallback) => frames.push(frame));
  vi.stubGlobal("cancelAnimationFrame", () => {
    frames = [];
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("the shortest network", () => {
  it("draws the map and the chart, every equation explained, and waits with a single crossing", async () => {
    renderWithProviders(<ShortestnetPage />);
    expect(await map()).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_chart })).toBeInTheDocument();
    // Two in the model, four in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    await says(S.cross, { length: "282.8", sides: "300.0" });
  });

  it("lets the film pull the square's crossings to the shortest network", async () => {
    renderWithProviders(<ShortestnetPage />);
    await map();
    restart();
    // At rest after some six seconds, however many frames the run loses at its start.
    passSeconds(9);
    await says(S.best, { length: "273.2", saved: "26.8" });
    expect(sliderText(X.play.gap)).toMatch(/^42\.3/);
  }, 180_000);

  it("says whether crossings set by hand are too close or too far apart", async () => {
    renderWithProviders(<ShortestnetPage />);
    await map();
    setSlider(X.play.gap, "20");
    await says(S.close, { length: "276.1", angle: "102.7" });
    setSlider(X.play.gap, "80");
    await says(S.wide, { length: "284.0", angle: "157.4" });
  });

  it("stops at the longer network of a rectangle that is not quite square", async () => {
    renderWithProviders(<ShortestnetPage />);
    await map();
    await setUp(3);
    await says(S.cross, { length: "250.0", sides: "250.0" });
    restart();
    passSeconds(9);
    await says(S.trap, { length: "248.2", more: "18.3", shortest: "229.9" });
  }, 180_000);

  it("has no rest across a narrow rectangle, and fits the crossings to the other side", async () => {
    renderWithProviders(<ShortestnetPage />);
    await map();
    await setUp(4);
    await says(S.slope, { length: "350.0" });
    pick(X.play.ways.across);
    await says(S.close, { length: "273.6", angle: "53.1" });
  });

  it("stops for a number typed while it runs, and leaves it as it is typed", async () => {
    renderWithProviders(<ShortestnetPage />);
    await map();
    restart();
    passSeconds(1);
    const field = screen.getByRole("textbox", { name: new RegExp(`^${X.play.gap}`) });
    act(() => field.focus());
    act(() => fireEvent.change(field, { target: { value: "9" } }));
    passSeconds(1);
    expect(field).toHaveValue("9");
    expect(screen.queryByRole("button", { name: PLAY.pause })).not.toBeInTheDocument();
  });

  it("previews the map, no controls", async () => {
    renderWithProviders(<ShortestnetPreview paused />);
    expect(await map()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

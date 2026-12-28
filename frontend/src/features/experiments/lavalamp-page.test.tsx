/**
 * The page of the lamp in which wax rises and sinks against the engine's defaults (`src/test/experiments.ts`): the lamp and the chart, every
 * equation explained; the middle ball that warms, rises, hangs at the top and sinks; the lamp too cool and too hot; the check cases' "Set it
 * up"; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { LavalampPage, LavalampPreview } from "./lavalamp-page";

const X = E.lavalamp;
const S = X.play.status;
const plain = (text: string | null | undefined) => (text ?? "").replaceAll("\u00a0", " ");
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The line beside the drawing: the kit's tiles have empty status regions of their own, so it is found by its words. */
const lines = () => screen.getAllByRole("status").map((element) => plain(element.textContent));
const says = (line: string, values: Record<string, string> = {}) =>
  waitFor(() => expect(lines()).toContain(plain(fill(line, values))));
/** A sentence whatever its temperature: its words up to the first value. */
const begins = (line: string) => {
  const words = plain(line.split("{{")[0]);
  expect(lines().some((text) => text.startsWith(words))).toBe(true);
};
const lamp = () => screen.findByRole("img", { name: X.view_lamp });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const setUp = async (index: number) => {
  const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
  expect(buttons).toHaveLength(6);
  act(() => fireEvent.click(buttons[index]));
};

/** Frames by hand, each a twentieth of a second: a second of the lamp at the page's pace. */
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

describe("the lamp in which wax rises and sinks", () => {
  it("draws the lamp and the chart, every equation explained, the balls still cool at the foot", async () => {
    renderWithProviders(<LavalampPage />);
    expect(await lamp()).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_chart })).toBeInTheDocument();
    // Two in the model, three in how it is computed, one in the trick, six check cases.
    expect(legends()).toHaveLength(12);
    begins(S.warms);
  });

  it("sends the middle ball up after some four minutes and down again after some seven", async () => {
    renderWithProviders(<LavalampPage />);
    await lamp();
    press(PLAY.restart);
    // Twenty times faster: the ball leaves the foot after 252 s of the lamp, the top after 421 s; a few frames may go lost at the start.
    passSeconds(13.1);
    begins(S.rises);
    passSeconds(3);
    begins(S.cools);
    passSeconds(5.4);
    begins(S.sinks);
    passSeconds(2);
    begins(S.warms);
  }, 180_000);

  it("stops with a lamp too cool and with one too hot", async () => {
    renderWithProviders(<LavalampPage />);
    await lamp();
    press(X.play.lamps.cool);
    await says(S.lies);
    expect(screen.getAllByText(X.play.no_round.lies)).toHaveLength(3);
    press(X.play.lamps.hot);
    await says(S.floats);
    expect(screen.getAllByText(X.play.no_round.floats)).toHaveLength(3);
    press(X.play.lamps.right);
    begins(S.warms);
  });

  it("leaves the wax at the foot with one per cent more of the heavy liquid", async () => {
    renderWithProviders(<LavalampPage />);
    await lamp();
    setSlider(X.play.heavy_pct, "46.4");
    await says(S.lies);
  });

  it("sets up a check case's lamp, the balls at the foot", async () => {
    renderWithProviders(<LavalampPage />);
    await lamp();
    await setUp(4);
    expect(sliderText(X.play.foot_c)).toMatch(/^55/);
    begins(S.warms);
  });

  it("previews the lamp, no controls", async () => {
    renderWithProviders(<LavalampPreview paused />);
    expect(await lamp()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

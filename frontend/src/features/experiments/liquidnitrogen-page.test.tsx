/**
 * The liquid nitrogen's page against the engine's defaults (`src/test/experiments.ts`): the flower, the chart and the cubes, every equation
 * explained; the run to its end; every sentence of the status line at a setting that gives it; the room's air; the check cases' "Set it up";
 * and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { LiquidnitrogenPage, LiquidnitrogenPreview } from "./liquidnitrogen-page";

const X = E.liquidnitrogen;
const S = X.play.status;
const plain = (text: string | null | undefined) => (text ?? "").replaceAll("\u00a0", " ");
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The line beside the drawing: the kit's tiles have empty status regions of their own, so it is found by its words. */
const lines = () => screen.getAllByRole("status").map((element) => plain(element.textContent));
const says = (line: string, values: Record<string, string> = {}) =>
  waitFor(() => expect(lines()).toContain(plain(fill(line, values))));
const seconds = (n: string) => fill(X.play.time_s, { n });
const flower = () => screen.findByRole("img", { name: X.view_flower });
const MINUS = "\u2212";
const setUp = async (index: number) => {
  const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
  expect(buttons).toHaveLength(6);
  act(() => fireEvent.click(buttons[index]));
};

/** Frames by hand, each a twentieth of a second: the page's loop counts no longer step. */
let frames: FrameRequestCallback[] = [];
let now = 0;
const passSeconds = (length: number) => {
  for (let i = 0; i < length * 20; i += 1) {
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

describe("one litre becomes seven hundred", () => {
  it("draws the flower, the chart and the cubes, every equation explained, and waits at the start", async () => {
    renderWithProviders(<LiquidnitrogenPage />);
    expect(await flower()).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_chart })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_volume })).toBeInTheDocument();
    // One in the model, three in how it is computed, one in the trick, six check cases.
    expect(legends()).toHaveLength(11);
    await says(S.start, { warm: "20" });
  });

  it("runs to its end, everything as cold as the nitrogen", async () => {
    renderWithProviders(<LiquidnitrogenPage />);
    await flower();
    act(() => fireEvent.click(screen.getByRole("button", { name: PLAY.restart })));
    // 70 s of the dip at six a second, and however many frames the run loses at its start.
    passSeconds(14);
    await says(S.done, { time: seconds("70"), cold: `${MINUS}196`, boiled: "43", gas: "30" });
  }, 180_000);

  it("lets a number be typed while it runs: the clock stands once its field is entered", async () => {
    renderWithProviders(<LiquidnitrogenPage />);
    await flower();
    act(() => fireEvent.click(screen.getByRole("button", { name: PLAY.restart })));
    passSeconds(1);
    const field = screen.getByRole("textbox", { name: (name) => name.startsWith(X.play.seconds) });
    act(() => field.focus());
    const held = sliderText(X.play.seconds);
    passSeconds(1);
    expect(sliderText(X.play.seconds)).toBe(held);
  });

  it("freezes the petals first, then the stem", async () => {
    renderWithProviders(<LiquidnitrogenPage />);
    await flower();
    setSlider(X.play.seconds, "2");
    await says(S.wet, { time: seconds("2.0"), petals: "74", stem: "0" });
    setSlider(X.play.seconds, "5");
    await says(S.petals, { time: seconds("5.0"), petals_c: `${MINUS}155`, stem: "5" });
    setSlider(X.play.seconds, "45");
    await says(S.frozen, { time: seconds("45"), petals_c: `${MINUS}196`, stem_c: `${MINUS}168` });
  });

  it("freezes a thin stem before thick petals", async () => {
    renderWithProviders(<LiquidnitrogenPage />);
    await flower();
    setSlider(X.play.petal_mm, "1");
    setSlider(X.play.stem_mm, "2");
    setSlider(X.play.seconds, "7");
    await says(S.stem, { time: seconds("7.0"), stem_c: `${MINUS}8`, petals: "79" });
  });

  it("warns of the air when ten litres boil away in a small room", async () => {
    renderWithProviders(<LiquidnitrogenPage />);
    await flower();
    expect(screen.queryByText(plain(X.play.low))).not.toBeInTheDocument();
    setSlider(X.play.litres, "10");
    expect(await screen.findByText(plain(X.play.low))).toBeInTheDocument();
  });

  it("sets up the room of ten cubic metres", async () => {
    renderWithProviders(<LiquidnitrogenPage />);
    await flower();
    await setUp(5);
    await waitFor(() => expect(sliderText(X.play.room_m3)).toMatch(/^10/));
  });

  it("previews the flower, no controls", async () => {
    renderWithProviders(<LiquidnitrogenPreview paused />);
    expect(await flower()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

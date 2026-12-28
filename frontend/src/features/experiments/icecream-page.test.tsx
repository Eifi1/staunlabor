/**
 * The page of why ice cream is creamy against the engine's defaults (`src/test/experiments.ts`): the litre, the chart and the bars, every equation
 * explained; four weeks run to their end; the freezer that stays cold; crystals that are large from the start; the measured dots, which stand
 * only beside the setting they belong to; the check cases' "Set it up"; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { IcecreamPage, IcecreamPreview } from "./icecream-page";

const X = E.icecream;
const S = X.play.status;
const plain = (text: string | null | undefined) => (text ?? "").replaceAll("\u00a0", " ");
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The line beside the drawing: the kit's tiles have empty status regions of their own, so it is found by its words. */
const lines = () => screen.getAllByRole("status").map((element) => plain(element.textContent));
const says = (line: string, values: Record<string, string>) =>
  waitFor(() => expect(lines()).toContain(plain(fill(line, values))));
const tub = () => screen.findByRole("img", { name: X.view_tub });
const crystals = () => screen.getByTestId("crystals").childElementCount;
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

describe("why ice cream is creamy", () => {
  it("draws the litre, the chart and the bars, every equation explained, and waits with fine crystals", async () => {
    renderWithProviders(<IcecreamPage />);
    expect(await tub()).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_chart })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_hour })).toBeInTheDocument();
    // Two in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(10);
    await says(S.fresh_fine, { count: "36.1", size: "30.0" });
  });

  it("runs to the end of the four weeks, with a few large crystals left", async () => {
    renderWithProviders(<IcecreamPage />);
    await tub();
    const many = crystals();
    // Set near the end, the run is short: the whole of it would be eight hundred frames.
    setSlider(X.play.days, "27");
    act(() => fireEvent.click(screen.getByRole("button", { name: PLAY.run })));
    passSeconds(4);
    await says(S.coarse, { days: "28.0", count: "0.46", size: "128.4" });
    expect(sliderText(X.play.days)).toMatch(/^28/);
    expect(crystals()).toBeLessThan(many / 10);
  }, 180_000);

  it("begins anew on restart", async () => {
    renderWithProviders(<IcecreamPage />);
    await tub();
    setSlider(X.play.days, "28");
    restart();
    passSeconds(1);
    expect(Number.parseFloat(sliderText(X.play.days) ?? "")).toBeLessThan(2);
  });

  it("stays fine for four weeks where it always stays cold", async () => {
    renderWithProviders(<IcecreamPage />);
    await tub();
    setSlider(X.play.warm, "-15");
    setSlider(X.play.days, "28");
    await says(S.fine, { days: "28.0", count: "12.1", size: "43.2" });
  });

  it("says so when the crystals are large from the start", async () => {
    renderWithProviders(<IcecreamPage />);
    await tub();
    await setUp(3);
    await says(S.fresh_coarse, { count: "7.8", size: "50.0" });
  });

  it("shows the measured sizes only beside the setting they belong to", async () => {
    renderWithProviders(<IcecreamPage />);
    await tub();
    expect(screen.queryAllByTestId("measured")).toHaveLength(0);
    await setUp(4);
    await says(S.coarse, { days: "14.0", count: "0.86", size: "104.4" });
    expect(screen.getAllByTestId("measured")).toHaveLength(3);
    setSlider(X.play.warm, "-6");
    await waitFor(() => expect(screen.queryAllByTestId("measured")).toHaveLength(0));
  });

  it("stands once the reader is in the field its clock moves, or the next frame would type over him", async () => {
    renderWithProviders(<IcecreamPage />);
    await tub();
    act(() => fireEvent.click(screen.getByRole("button", { name: PLAY.start })));
    expect(screen.getByRole("button", { name: PLAY.pause })).toBeInTheDocument();
    act(() => screen.getByRole("textbox", { name: new RegExp(X.play.days) }).focus());
    expect(screen.queryByRole("button", { name: PLAY.pause })).not.toBeInTheDocument();
  });

  it("previews the ice cream, no controls", async () => {
    renderWithProviders(<IcecreamPreview paused />);
    expect(await tub()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

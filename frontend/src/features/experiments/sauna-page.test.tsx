/**
 * The sauna's page against the engine's defaults (`src/test/experiments.ts`): the four patches, the chart and the trick's bars, every
 * equation explained; the run to its end; every sentence of the status line at a setting that gives it; a time set by hand; the check cases'
 * "Set it up"; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { SaunaPage, SaunaPreview } from "./sauna-page";

const X = E.sauna;
const S = X.play.status;
const plain = (text: string | null | undefined) => (text ?? "").replaceAll("\u00a0", " ");
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The line beside the drawing: the kit's tiles have empty status regions of their own, so it is found by its words. */
const lines = () => screen.getAllByRole("status").map((element) => plain(element.textContent));
const says = (line: string, values: Record<string, string> = {}) =>
  waitFor(() => expect(lines()).toContain(plain(fill(line, values))));
const minutes = (n: string) => fill(X.play.time_min, { n });
const seconds = (n: string) => fill(X.play.time_s, { n });
const skin = () => screen.findByRole("img", { name: X.view_skin });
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

describe("ninety degrees, and no burn", () => {
  it("draws the skin, the chart and the bars, every equation explained, and waits at the start", async () => {
    renderWithProviders(<SaunaPage />);
    expect(await skin()).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_chart })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_flow })).toBeInTheDocument();
    // Two in the model, three in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    await says(S.start, { skin: "35" });
  });

  it("runs its nine minutes to the end, the skin in the air at the mark", async () => {
    renderWithProviders(<SaunaPage />);
    await skin();
    restart();
    // However many frames the run loses at its start, after eighteen seconds it has ended.
    passSeconds(18);
    await says(S.hot, { time: minutes("9.0"), air: "44.7", water: "58.5", harm: "44" });
  }, 180_000);

  it("lets water settle first, then sweat evaporate, and a ladle bring the water back", async () => {
    renderWithProviders(<SaunaPage />);
    await skin();
    setSlider(X.play.seconds, "10");
    await says(S.wet, { time: seconds("10"), air: "37.3", water: "53.8" });
    setSlider(X.play.seconds, "60");
    await says(S.sweat, { time: minutes("1.0"), air: "39.8", water: "56.7" });
    pick("1");
    setSlider(X.play.seconds, "240");
    await says(S.wet, { time: minutes("4.0"), air: "42.8", water: "58.0" });
  });

  it("cools the skin in a room at 40 degrees", async () => {
    renderWithProviders(<SaunaPage />);
    await skin();
    setSlider(X.play.air_c, "40");
    setSlider(X.play.seconds, "60");
    await says(S.cools, { time: minutes("1.0"), air: "33.8", water: "56.7" });
  });

  it("sets up the hottest water of 1775, after a second", async () => {
    renderWithProviders(<SaunaPage />);
    await skin();
    await setUp(5);
    await says(S.wet, { time: seconds("1.0"), air: "35.8", water: "44.6" });
    expect(sliderText(X.play.water_c)).toMatch(/^50\.6/);
  });

  it("previews the skin, no controls", async () => {
    renderWithProviders(<SaunaPreview paused />);
    expect(await skin()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

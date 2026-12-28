/**
 * The blocked motor's page against the engine's defaults (`src/test/experiments.ts`): the motor, its two charts, every equation explained;
 * the shaft held until the winding is at its limit, and let go in time; every sentence of the status line at a setting that gives it; the
 * check cases' "Set it up"; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { StallcurrentPage, StallcurrentPreview } from "./stallcurrent-page";

const X = E.stallcurrent;
const S = X.play.status;
const plain = (text: string | null | undefined) => (text ?? "").replaceAll("\u00a0", " ");
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The line beside the drawing: the kit's tiles have empty status regions of their own, so it is found by its words. */
const lines = () => screen.getAllByRole("status").map((element) => plain(element.textContent));
const says = (line: string, values: Record<string, string>) =>
  waitFor(() => expect(lines()).toContain(plain(fill(line, values))));
const motor = () => screen.findByRole("img", { name: X.view_motor });
const shaft = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const setUp = async (index: number) => {
  const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
  expect(buttons).toHaveLength(6);
  act(() => fireEvent.click(buttons[index]));
};

/** Frames by hand, each a twentieth of a second: the page's clock stands until they come. */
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

describe("the blocked motor gets hot", () => {
  it("draws the turning motor and the charts, every equation explained", async () => {
    renderWithProviders(<StallcurrentPage />);
    expect(await motor()).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_chart })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_warm })).toBeInTheDocument();
    // Two in the model, three in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    await says(S.turning, { back: "11.0", volts: "12.0", current: "0.45", temp: "25" });
  });

  it("stops at the limit once the shaft is held, 6.7 seconds after a cold start", async () => {
    renderWithProviders(<StallcurrentPage />);
    await motor();
    shaft(X.play.shafts.held);
    await says(S.held, { volts: "12.0", current: "5.50", heat: "66.1", temp: "25" });
    passSeconds(8);
    await says(S.limit, { time: "6.7", limit: "100" });
  }, 180_000);

  it("cools again when it is let go in time", async () => {
    renderWithProviders(<StallcurrentPage />);
    await motor();
    shaft(X.play.shafts.held);
    passSeconds(4);
    shaft(X.play.shafts.free);
    passSeconds(60);
    await says(S.turning, { back: "11.0", volts: "12.0", current: "0.45", temp: "31" });
  }, 180_000);

  it("names a load that lasts too long, one that is too great, and a voltage too low to harm", async () => {
    renderWithProviders(<StallcurrentPage />);
    await motor();
    setSlider(X.play.load_mnm, "40");
    await says(S.over, { current: "1.74", lasting: "1.25", temp: "25", limit: "100" });
    setSlider(X.play.load_mnm, "60");
    setSlider(X.play.volts, "5");
    await says(S.heavy, { volts: "5.0", current: "2.29", heat: "11.5", temp: "25" });
    setSlider(X.play.volts, "3");
    shaft(X.play.shafts.held);
    await says(S.cool, { volts: "3.0", current: "1.38", heat: "4.1", temp: "25", limit: "100" });
  });

  it("sets up the time to the limit", async () => {
    renderWithProviders(<StallcurrentPage />);
    await motor();
    await setUp(5);
    await says(S.limit, { time: "6.7", limit: "100" });
    expect(screen.getByRole("radio", { name: X.play.shafts.held })).toBeChecked();
  });

  it("previews the motor, no controls", async () => {
    renderWithProviders(<StallcurrentPreview paused />);
    expect(await motor()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

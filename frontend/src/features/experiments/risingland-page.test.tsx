/**
 * The page of Sweden's rise against the engine's defaults (`src/test/experiments.ts`): the hill, the chart and the trick's bars, every equation
 * explained; the run that stops today and goes on to its end; the years set by hand; the south, where the sea came back; the check cases'
 * "Set it up"; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { formatNumber } from "@/shared/lib/format";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { RisinglandPage, RisinglandPreview } from "./risingland-page";

const X = E.risingland;
const S = X.play.status;
const plain = (text: string | null | undefined) => (text ?? "").replaceAll("\u00a0", " ");
const whole = (value: number) => formatNumber(value, 0, "en");
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The line beside the drawing: the kit's tiles have empty status regions of their own, so it is found by its words. */
const lines = () => screen.getAllByRole("status").map((element) => plain(element.textContent));
const says = (line: string, values: Record<string, string> = {}) =>
  waitFor(() => expect(lines()).toContain(plain(fill(line, values))));
const coast = () => screen.findByRole("img", { name: X.view_coast });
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

describe("Sweden still rising", () => {
  it("draws the hill, the chart and the bars, every equation explained, and waits with the ice just gone", async () => {
    renderWithProviders(<RisinglandPage />);
    expect(await coast()).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_chart })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_halving })).toBeInTheDocument();
    // Two in the model, two in how it is computed, one in the trick, six check cases.
    expect(legends()).toHaveLength(11);
    await says(S.ice_gone, { height: "329", rate: "80.4" });
  });

  it("rises from the start until today and stops there", async () => {
    renderWithProviders(<RisinglandPage />);
    await coast();
    restart();
    passSeconds(12);
    await says(S.today, { rate: "8.0", left: "36.4" });
  }, 180_000);

  it("lets a number be typed while it runs: the clock stands once its field is entered", async () => {
    renderWithProviders(<RisinglandPage />);
    await coast();
    restart();
    passSeconds(1);
    const field = screen.getByRole("textbox", { name: (name) => name.startsWith(X.play.years) });
    act(() => field.focus());
    const held = sliderText(X.play.years);
    passSeconds(1);
    expect(sliderText(X.play.years)).toBe(held);
  });

  it("knows the years set by hand, before today and after", async () => {
    renderWithProviders(<RisinglandPage />);
    await coast();
    setSlider(X.play.years, "-2000");
    await says(S.past, { years: whole(2000), rate: "12.4", height: "20" });
    setSlider(X.play.years, "10000");
    await says(S.future, { years: whole(10000), height: "32", rate: "0.9", left: "4.0" });
  });

  it("lets the sea come back over the old shores in the south", async () => {
    renderWithProviders(<RisinglandPage />);
    await coast();
    pick(X.play.places.south);
    setSlider(X.play.years, "-9000");
    await says(S.flooding, { years: whole(9000), rate: "0.7", sea: "9.9", height: "14" });
  });

  it("sets up the harbour of a Viking town", async () => {
    renderWithProviders(<RisinglandPage />);
    await coast();
    await setUp(2);
    await says(S.past, { years: whole(1100), rate: "4.8", height: "4.7" });
    expect(sliderText(X.play.rate)).toMatch(/^3\.8/);
  });

  it("previews the hill, no controls", async () => {
    renderWithProviders(<RisinglandPreview paused />);
    expect(await coast()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

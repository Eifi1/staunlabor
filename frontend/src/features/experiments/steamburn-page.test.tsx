/**
 * The page of the heat hidden in steam against the engine's defaults (`src/test/experiments.ts`): the two grams and the trick's chart,
 * every equation explained; the run to its end; another end; the two jugs of milk; the check cases' "Set it up"; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { SteamburnPage, SteamburnPreview } from "./steamburn-page";

const X = E.steamburn;
const S = X.play.status;
const plain = (text: string | null | undefined) => (text ?? "").replaceAll("\u00a0", " ");
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The line beside the drawing: the kit's tiles have empty status regions of their own, so it is found by its words. */
const lines = () => screen.getAllByRole("status").map((element) => plain(element.textContent));
const says = (line: string, values: Record<string, string> = {}) =>
  waitFor(() => expect(lines()).toContain(plain(fill(line, values))));
const grams = () => screen.findByRole("img", { name: X.view_gram });
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));

/** Frames by hand: each lets a twentieth of a second pass. */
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

describe("the heat hidden in steam", () => {
  it("draws the two grams and the chart, every equation explained, and waits at first", async () => {
    renderWithProviders(<SteamburnPage />);
    expect(await grams()).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_heat })).toBeInTheDocument();
    // Two in the model, one in how it is computed, one in the trick, six check cases.
    expect(legends()).toHaveLength(10);
    await says(S.gram_ready);
  });

  it("lets the boiling water finish first and the steam last", async () => {
    renderWithProviders(<SteamburnPage />);
    await grams();
    // Restart also starts, from the beginning, whatever the kit calls Run just then.
    act(() => fireEvent.click(screen.getByRole("button", { name: PLAY.restart })));
    passSeconds(4);
    await says(S.gram_condensing);
    // However many frames the run loses at its start, after twelve seconds it has ended.
    passSeconds(8);
    await says(S.gram_done, { end: "0", steam: "2,675", water: "418", times: "6.4" });
  }, 180_000);

  it("widens the steam's lead when the gram ends warmer", async () => {
    renderWithProviders(<SteamburnPage />);
    await grams();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    await says(S.gram_done, { end: "0", steam: "2,675", water: "418", times: "6.4" });
    setSlider(X.play.end_c, "35");
    await says(S.gram_done, { end: "35", steam: "2,529", water: "272", times: "9.3" });
  });

  it("heats the milk with 17 g of steam or 248 g of boiling water", async () => {
    renderWithProviders(<SteamburnPage />);
    await grams();
    pick(X.play.scenes.milk);
    expect(await screen.findByRole("img", { name: X.view_milk })).toBeInTheDocument();
    await says(S.milk_ready, { milk: "200", start: "5", goal: "60" });
    expect(sliderText(X.play.dry)).toMatch(/^100\b/);
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    act(() => fireEvent.click(buttons[4]));
    await says(S.milk_done, { goal: "60", steam: "17.1", water: "248" });
    setSlider(X.play.dry, "90");
    await says(S.milk_done, { goal: "60", steam: "18.9", water: "248" });
  });

  it("sets up the weighed jug", async () => {
    renderWithProviders(<SteamburnPage />);
    await grams();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    act(() => fireEvent.click(buttons[2]));
    await says(S.milk_done, { goal: "60", steam: "20.2", water: "293" });
    expect(sliderText(X.play.milk_g)).toMatch(/^250\b/);
  });

  it("previews the two grams, no controls", async () => {
    renderWithProviders(<SteamburnPreview paused />);
    expect(await grams()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

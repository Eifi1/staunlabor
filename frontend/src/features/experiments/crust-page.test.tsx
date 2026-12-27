/**
 * The brown crust's page against the engine's defaults (`src/test/experiments.ts`): the loaf and the trick's chart, every equation
 * explained; the run to its end in the oven and in the pot; drier dough; the check cases' "Set it up"; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { CrustPage, CrustPreview } from "./crust-page";

const X = E.crust;
const S = X.play.status;
const plain = (text: string | null | undefined) => (text ?? "").replaceAll("\u00a0", " ");
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The line beside the drawing: the kit's tiles have empty status regions of their own, so it is found by its words. */
const lines = () => screen.getAllByRole("status").map((element) => plain(element.textContent));
const says = (line: string, values: Record<string, string> = {}) =>
  waitFor(() => expect(lines()).toContain(plain(fill(line, values))));
const loaf = () => screen.findByRole("img", { name: X.view_oven });
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const restart = () => act(() => fireEvent.click(screen.getByRole("button", { name: PLAY.restart })));
const setUp = async (index: number) => {
  const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
  expect(buttons).toHaveLength(6);
  act(() => fireEvent.click(buttons[index]));
};
const BAKED = { minutes: "40", surface: "172", dry: "8.9", brown: "75", middle: "79" };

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

describe("the brown crust", () => {
  it("draws the loaf and the chart, every equation explained, and waits at first", async () => {
    renderWithProviders(<CrustPage />);
    expect(await loaf()).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_pace })).toBeInTheDocument();
    // Two in the model, two in how it is computed, one in the trick, six check cases.
    expect(legends()).toHaveLength(11);
    await says(S.oven_ready, { oven: "220", minutes: "40" });
  });

  it("dries outside and browns there in the oven", async () => {
    renderWithProviders(<CrustPage />);
    await loaf();
    restart();
    passSeconds(5);
    await says(S.oven_crust);
    // However many frames the run loses at its start, after thirteen seconds it has ended.
    passSeconds(8);
    await says(S.oven_done, BAKED);
  }, 180_000);

  it("stays pale in boiling water, where the oven's slider is gone", async () => {
    renderWithProviders(<CrustPage />);
    await loaf();
    pick(X.play.ways.pot);
    expect(await screen.findByRole("img", { name: X.view_pot })).toBeInTheDocument();
    expect(screen.queryByRole("slider", { name: new RegExp(X.play.oven_c) })).not.toBeInTheDocument();
    await says(S.pot_ready, { minutes: "40" });
    restart();
    passSeconds(13);
    await says(S.pot_done, { minutes: "40", surface: "100", brown: "10", middle: "70" });
  }, 180_000);

  it("browns drier dough sooner", async () => {
    renderWithProviders(<CrustPage />);
    await loaf();
    await setUp(2);
    await says(S.oven_done, BAKED);
    setSlider(X.play.minutes, "20");
    await says(S.oven_done, { minutes: "20", surface: "153", dry: "4.8", brown: "26", middle: "49" });
    setSlider(X.play.water, "10");
    await says(S.oven_done, { minutes: "20", surface: "185", dry: "14.7", brown: "71", middle: "89" });
  });

  it("sets up the coolest measured oven", async () => {
    renderWithProviders(<CrustPage />);
    await loaf();
    await setUp(0);
    await says(S.oven_done, { minutes: "40", surface: "144", dry: "6.4", brown: "37", middle: "75" });
    expect(sliderText(X.play.oven_c)).toMatch(/^190\b/);
  });

  it("previews the loaf, no controls", async () => {
    renderWithProviders(<CrustPreview paused />);
    expect(await loaf()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

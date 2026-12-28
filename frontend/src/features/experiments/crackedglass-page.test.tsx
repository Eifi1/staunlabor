/**
 * The page of the glass that hot water cracks against the engine's defaults (`src/test/experiments.ts`): the wall and the chart, every
 * equation explained; the thick wall that cracks and the thin one that holds; the other glass, the spoon and the warmed glass; cold water in a
 * hot glass; water as warm as the glass; the check cases' "Set it up"; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { CrackedglassPage, CrackedglassPreview } from "./crackedglass-page";

const X = E.crackedglass;
const S = X.play.status;
const plain = (text: string | null | undefined) => (text ?? "").replaceAll("\u00a0", " ");
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The line beside the drawing: the kit's tiles have empty status regions of their own, so it is found by its words. */
const lines = () => screen.getAllByRole("status").map((element) => plain(element.textContent));
const says = (line: string, values: Record<string, string> = {}) =>
  waitFor(() => expect(lines()).toContain(plain(fill(line, values))));
const wall = () => screen.findByRole("img", { name: X.view_wall });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const setUp = async (index: number) => {
  const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
  expect(buttons).toHaveLength(5);
  act(() => fireEvent.click(buttons[index]));
};

/** Frames by hand, each a twentieth of a second. */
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

describe("the glass that hot water cracks", () => {
  it("draws the wall and the chart, every equation explained, and cracks the thick glass", async () => {
    renderWithProviders(<CrackedglassPage />);
    expect(await wall()).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_chart })).toBeInTheDocument();
    // Two in the model, two in how it is computed, five check cases.
    expect(legends()).toHaveLength(9);
    expect(screen.queryByTestId("crack")).not.toBeInTheDocument();
    // However many frames the run loses at its start, after ten seconds it has ended.
    passSeconds(10);
    await says(S.cracked_hot, { seconds: "8.9", bears: "13.0" });
    expect(screen.getByTestId("crack")).toBeInTheDocument();
  }, 180_000);

  it("holds once the wall is thin, the glass another or warmed, but not for a spoon", async () => {
    renderWithProviders(<CrackedglassPage />);
    await wall();
    // The first case is the page's own wall at the end of its pour.
    await setUp(0);
    await says(S.cracked_hot, { seconds: "8.9", bears: "13.0" });
    press(X.play.spoon);
    await says(S.cracked_hot, { seconds: "9.2", bears: "13.0" });
    expect(screen.getByTestId("spoon")).toBeInTheDocument();
    press(X.play.spoon);
    setSlider(X.play.wall_mm, "2");
    await says(S.held_hot, { when: "1.6", most: "9.6", bears: "13.0" });
    expect(screen.queryByTestId("crack")).not.toBeInTheDocument();
    setSlider(X.play.wall_mm, "8");
    press(X.play.kinds.boro);
    await says(S.held_hot, { when: "15.6", most: "4.9", bears: "13.0" });
    press(X.play.kinds.soda);
    setSlider(X.play.glass_c, "40");
    await says(S.held_hot, { when: "17.5", most: "11.6", bears: "13.0" });
  });

  it("does nothing with water as warm as the glass", async () => {
    renderWithProviders(<CrackedglassPage />);
    await wall();
    setSlider(X.play.glass_c, "50");
    setSlider(X.play.water_c, "50");
    await says(S.same, { water: "50" });
  });

  it("sets up cold water in a hot glass", async () => {
    renderWithProviders(<CrackedglassPage />);
    await wall();
    await setUp(1);
    await says(S.at_once, { bears: "13.0" });
    expect(sliderText(X.play.glass_c)).toMatch(/^100/);
    expect(sliderText(X.play.water_c)).toMatch(/^20/);
  });

  it("previews the wall, no controls", async () => {
    renderWithProviders(<CrackedglassPreview paused />);
    expect(await wall()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

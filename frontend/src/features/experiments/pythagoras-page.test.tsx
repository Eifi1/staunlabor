/**
 * The page of two squares that fill a third against the engine's defaults (`src/test/experiments.ts`): the wheel, the chart and the shears,
 * every equation explained; the wheel tipped over and back; an angle that is not a right one; the wheel turned by hand for a reader who asked
 * for reduced motion; the check cases' "Set it up"; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { PythagorasPage, PythagorasPreview } from "./pythagoras-page";

const X = E.pythagoras;
const S = X.play.status;
const plain = (text: string | null | undefined) => (text ?? "").replaceAll("\u00a0", " ");
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The line beside the drawing: the kit's tiles have empty status regions of their own, so it is found by its words. */
const lines = () => screen.getAllByRole("status").map((element) => plain(element.textContent));
const says = (line: string, values: Record<string, string>) =>
  waitFor(() => expect(lines()).toContain(plain(fill(line, values))));
const wheel = () => screen.findByRole("img", { name: X.view_wheel });
/** Restart fills the boxes and tips the wheel, whether it stood or moved. */
const tip = () =>
  act(() => fireEvent.click(screen.getByRole("button", { name: DEFAULT_PLAY_CONTROLS_LABELS.restart })));
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));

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
/** A reader's browser that asks for reduced motion: jsdom has no matchMedia of its own. */
const askForStillness = () =>
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: query === "(prefers-reduced-motion: reduce)",
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  }));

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

describe("two squares that fill a third", () => {
  it("draws the wheel, the chart and the squares, every equation explained, two boxes full", async () => {
    renderWithProviders(<PythagorasPage />);
    expect(await wheel()).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_chart })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_shear })).toBeInTheDocument();
    // Three in the model, one in how it is computed, one in the trick, six check cases.
    expect(legends()).toHaveLength(11);
    await says(S.ready, { water: "7.50" });
  });

  it("tips the water of two boxes into the third, which it just fills, and back again", async () => {
    renderWithProviders(<PythagorasPage />);
    await wheel();
    tip();
    passSeconds(3);
    expect(lines().some((line) => line.includes("has room for 7.50 L"))).toBe(true);
    passSeconds(7);
    await says(S.fits, { water: "7.50" });
    expect(sliderText(X.play.turn)).toMatch(/^180/);
    press(DEFAULT_PLAY_CONTROLS_LABELS.start);
    passSeconds(14);
    await says(S.ready, { water: "7.50" });
  }, 180_000);

  it("leaves water over at an acute angle and room empty at an obtuse one", async () => {
    askForStillness();
    renderWithProviders(<PythagorasPage />);
    await wheel();
    setSlider(X.play.angle, "60");
    await says(S.ready, { water: "7.50" });
    tip();
    await says(S.over, { left: "3.60" });
    setSlider(X.play.angle, "120");
    tip();
    await says(S.gap, { gap: "3.60" });
  });

  it("lets the water run when the wheel is turned by hand", async () => {
    askForStillness();
    renderWithProviders(<PythagorasPage />);
    await wheel();
    setSlider(X.play.turn, "180");
    await says(S.fits, { water: "7.50" });
    setSlider(X.play.turn, "0");
    await says(S.ready, { water: "7.50" });
  });

  it("sets up the strips, which leave water over, and the squares, which leave none", async () => {
    renderWithProviders(<PythagorasPage />);
    await wheel();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[5]));
    await says(S.over, { left: "1.20" });
    act(() => fireEvent.click(buttons[4]));
    await says(S.fits, { water: "7.50" });
  });

  it("pushes the squares into the big one by the slider", async () => {
    renderWithProviders(<PythagorasPage />);
    await wheel();
    setSlider(X.shear.slider, "100");
    await waitFor(() => expect(sliderText(X.shear.slider)).toMatch(/^100/));
  });

  it("previews the wheel, no controls", async () => {
    renderWithProviders(<PythagorasPreview paused />);
    expect(await wheel()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

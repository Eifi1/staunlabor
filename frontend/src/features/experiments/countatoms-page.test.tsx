/**
 * The page on counting atoms against the engine's defaults (`src/test/experiments.ts`): the drawings, every equation explained;
 * the zoom from the ball to its atoms, by the slider and by itself; the count held back until then; how many digits the two
 * readings leave known; the check cases' "Set it up"; and the preview.
 *
 * The frames are the test's own, so the zoom takes no time.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider, showAnswer } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { CountatomsPage, CountatomsPreview } from "./countatoms-page";
import { useTried } from "./tried";

const C = E.countatoms;
const S = C.play.status;
/** The page's own line among the `status` regions (the tiles have some of their own), its hard spaces kept. */
const says = (text: string, values: Record<string, string>) => {
  const line = Object.entries(values).reduce((all, [key, value]) => all.replaceAll(`{{${key}}}`, value), text);
  return waitFor(() => expect(screen.getAllByRole("status").map((element) => element.textContent)).toContain(line));
};
const ball = () => screen.findByRole("img", { name: C.view_scene });
const digits = () => screen.getByTestId("digits").textContent;
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));

let frames: FrameRequestCallback[] = [];
let clock = 0;
/** Lets so many frames of a tenth of a second go by. */
function run(count: number) {
  clock = Math.max(clock, performance.now());
  for (let i = 0; i < count && frames.length > 0; i++) {
    const due = frames;
    frames = [];
    clock += 100;
    act(() => due.forEach((frame) => frame(clock)));
  }
}

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
  frames = [];
  clock = 0;
  vi.stubGlobal("requestAnimationFrame", (frame: FrameRequestCallback) => frames.push(frame));
  vi.stubGlobal("cancelAnimationFrame", () => {
    frames = [];
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("how one counts atoms", () => {
  it("draws the ball and both charts, every equation explained, and holds the count back", async () => {
    renderWithProviders(<CountatomsPage />);
    expect(await ball()).toBeInTheDocument();
    expect(screen.getByRole("img", { name: C.view_ways })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: C.view_modern })).toBeInTheDocument();
    // Twelve of Perrin's and four of 2015.
    expect(screen.getAllByTestId("way")).toHaveLength(16);
    // Four in the model, one in how it is computed, five check cases.
    expect(legends()).toHaveLength(10);
    await says(S.smooth, {});
    expect(screen.queryByTestId("digits")).not.toBeInTheDocument();
    expect(screen.queryByText(C.play.per_kg)).not.toBeInTheDocument();
    showAnswer();
    expect(digits()).toBe("2151".padEnd(26, "?"));
    expect(screen.getByText(C.play.per_kg)).toBeInTheDocument();
  });

  it("shows rows of atoms on the way in, and counts them once a box stands large", async () => {
    renderWithProviders(<CountatomsPage />);
    await ball();
    expect(screen.queryByTestId("crystal")).not.toBeInTheDocument();
    setSlider(C.play.zoom, 7);
    await says(S.rows, {});
    expect(screen.getByTestId("crystal")).toBeInTheDocument();
    expect(screen.queryByTestId("digits")).not.toBeInTheDocument();
    setSlider(C.play.zoom, 8.2);
    await says(S.diameter_most, { parts: "3,100" });
    expect(screen.getByTestId("box")).toBeInTheDocument();
    expect(digits()).toBe("2151".padEnd(26, "?"));
  });

  it("zooms in by itself, stops for the reader's hand, and starts again from the ball", async () => {
    renderWithProviders(<CountatomsPage />);
    await ball();
    press(PLAY.start);
    for (let k = 0; k < 400 && !screen.queryByTestId("digits"); k++) run(1);
    expect(screen.getByTestId("digits")).toBeInTheDocument();
    setSlider(C.play.zoom, 2);
    run(20);
    expect(screen.getByRole("slider", { name: C.play.zoom })).toHaveAttribute("aria-valuetext", "2.0");
    setSlider(C.play.zoom, 8.2);
    press(PLAY.start);
    expect(screen.queryByTestId("crystal")).not.toBeInTheDocument();
    // Whoever is in the field stops it before he has typed anything.
    run(5);
    const field = screen.getByRole("textbox", { name: C.play.zoom });
    act(() => field.focus());
    const shown = (field as HTMLInputElement).value;
    run(20);
    expect(field).toHaveValue(shown);
  });

  it("knows more digits the better the ball is read, and says which reading spoils it", async () => {
    renderWithProviders(<CountatomsPage />);
    await ball();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(5);
    act(() => fireEvent.click(buttons[0]));
    await says(S.goal, { parts: "59,000,000" });
    expect(digits()).toBe("21518857".padEnd(26, "?"));
    // One picometre on the box's edge: the slider's last stop is ten.
    const field = screen.getByRole("textbox", { name: `${C.play.spacing_off} (fm)` });
    fireEvent.change(field, { target: { value: "1000" } });
    fireEvent.blur(field);
    await says(S.spacing_most, { parts: "180" });
    expect(digits()?.replaceAll("?", "")).toBe("21");
  });

  it("previews the ball, no controls", async () => {
    renderWithProviders(<CountatomsPreview paused />);
    expect(await ball()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

/**
 * Hot against cold in the freezer, the page against the engine's defaults (`src/test/experiments.ts`): the drawings and every
 * equation explained; the first experiment played to its end, where the cold water wins all three stopwatches; the second, where the
 * hot one has the first ice; the whole series; a lid; a warmer freezer taking the supercooling with it; a check case's "Set it up";
 * reduced motion; and the preview. The frames are the test's own.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { MpembaPage, MpembaPreview } from "./mpemba-page";

const M = E.mpemba;
const P = M.play;
const plain = (text: string) => text.replace(/\u00a0/g, " ");
const status = (key: keyof typeof P.status, run: number) =>
  plain(P.status[key].replace("{{run}}", String(run)).replace("{{runs}}", "20"));
/** The page's own line: the kit's tiles have `status` regions of their own, empty ones. */
const says = (text: string) =>
  expect(screen.getAllByRole("status").map((element) => plain(element.textContent ?? ""))).toContain(text);
const scene = () => screen.findByRole("img", { name: M.view_scene });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const choose = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
/** A stopwatch's row: hot, cold and who was first. */
const clock = (key: "zero" | "first" | "solid") =>
  Array.from(screen.getByTestId(`clock-${key}`).querySelectorAll("td"), (cell) => cell.textContent);
/** A tile's text: its label and its number. */
const tile = (label: string) => screen.getByText(plain(label)).closest(".\\@container")?.textContent ?? "";

let frames: FrameRequestCallback[] = [];
let now = 0;
/** Lets so many frames go by, a tenth of a second apart; the kit counts 0.05 s of each, so 240 play the twelve seconds of a run. */
function run(count: number) {
  now = Math.max(now, performance.now());
  for (let i = 0; i < count && frames.length > 0; i++) {
    const due = frames;
    frames = [];
    now += 100;
    act(() => due.forEach((frame) => frame(now)));
  }
}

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

describe("hot against cold in the freezer", () => {
  it("draws both beakers, the courses, the board and the trick, every equation explained", async () => {
    renderWithProviders(<MpembaPage />);
    await scene();
    for (const name of [M.view_chart, M.view_board, M.view_start]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // Four in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    says(status("running", 1));
    expect(clock("zero")[2]).toBe("–");
  });

  it("plays the first experiment to its end: the cold water wins all three stopwatches", async () => {
    renderWithProviders(<MpembaPage />);
    await scene();
    run(245);
    says(status("cold_cold", 1));
    expect(clock("zero")).toEqual(["254", "206", M.clocks.cold]);
    expect(clock("first")).toEqual(["370", "207", M.clocks.cold]);
    expect(clock("solid")).toEqual(["1,176", "1,164", M.clocks.cold]);
    expect(tile(P.chance_first)).toContain("34");
    expect(tile(P.chance_solid)).toContain("72");
  });

  it("goes on to the next experiment, where the hot water has the first ice", async () => {
    renderWithProviders(<MpembaPage />);
    await scene();
    press(P.next);
    says(status("running", 2));
    run(245);
    says(status("hot_hot", 2));
    expect(clock("zero")[2]).toBe(M.clocks.cold);
    press(PLAY.restart);
    says(status("running", 2));
  });

  it("plays all twenty: 8 first ices and 16 frozen through for the hot water, then draws a new series", async () => {
    renderWithProviders(<MpembaPage />);
    await scene();
    press(P.all);
    expect(screen.getAllByTestId("first-hot")).toHaveLength(8);
    expect(screen.getAllByTestId("solid-hot")).toHaveLength(16);
    press(P.next);
    says(status("running", 1));
    expect(screen.queryByTestId("first-hot")).not.toBeInTheDocument();
  });

  it("puts a lid on: nothing evaporates, and the cold water is all ice first", async () => {
    renderWithProviders(<MpembaPage />);
    await scene();
    choose(P.lid_on);
    setSlider(P.below, "0");
    expect(screen.getAllByTestId("lid")).toHaveLength(2);
    says(status("cold_cold", 1));
    expect(tile(P.lost_hot)).toContain("0.0");
    expect(tile(P.chance_solid)).toContain("0");
  });

  it("takes the supercooling along when the freezer is made warmer", async () => {
    renderWithProviders(<MpembaPage />);
    await scene();
    setSlider(P.air, "-5");
    expect(sliderText(P.below)).toContain("4.5");
  });

  it("sets up the measured beaker, played to its end", async () => {
    renderWithProviders(<MpembaPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    await waitFor(() => expect(clock("zero")).toEqual(["173", "102", M.clocks.cold]));
  });

  it("shows the end at once to a reader who asked for reduced motion", async () => {
    // jsdom has no matchMedia; here it answers as a reader's browser who asked for reduced motion.
    vi.stubGlobal("matchMedia", (query: string) => ({
      matches: query === "(prefers-reduced-motion: reduce)",
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
    }));
    renderWithProviders(<MpembaPage />);
    await scene();
    says(status("cold_cold", 1));
  });

  it("previews the beakers, no controls", async () => {
    renderWithProviders(<MpembaPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

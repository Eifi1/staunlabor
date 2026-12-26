/**
 * The chaos game, the page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the empty triangle,
 * every equation explained; one jump after the other with its way; every line of the status with a setting that gives it; another
 * polygon keeping its copies touching; a run that ends at ten thousand; new draws; a check case's "Set it up"; and the preview.
 *
 * The frames are the test's own, so ten seconds of jumping take none.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { formatNumber } from "@/shared/lib/format";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { ChaosgamePage, ChaosgamePreview } from "./chaosgame-page";

const G = E.chaosgame;
const P = G.play;
const plain = (text: string) => text.replace(/\u00a0/g, " ");
const fill = (line: string, values: Record<string, string>) =>
  plain(Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line));
/** The page's own line: the kit's tiles have `status` regions of their own, empty ones. */
const says = (text: string) =>
  expect(screen.getAllByRole("status").map((element) => plain(element.textContent ?? ""))).toContain(text);
const game = () => screen.findByRole("img", { name: G.view_game });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const choose = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const drawn = () =>
  screen
    .queryAllByTestId("dots")
    .map((path) => path.getAttribute("d"))
    .join("");
/** How many points the pictures show: the fern below has its own 8000. */
const points = () => drawn().split("M").length - 1 - 8000;
const many = formatNumber(10_000, 0, "en");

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

describe("the chaos game", () => {
  it("shows an empty triangle, the fern with its four rules, every equation explained", async () => {
    renderWithProviders(<ChaosgamePage />);
    await game();
    expect(screen.getAllByTestId("corner")).toHaveLength(3);
    expect(points()).toBe(0);
    expect(screen.getAllByTestId("rule")).toHaveLength(4);
    // Four in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    says(plain(P.status.start));
  });

  it("jumps once at a press, and draws the way while the jumps are few", async () => {
    renderWithProviders(<ChaosgamePage />);
    await game();
    press(P.one);
    press(P.one);
    expect(points()).toBe(2);
    expect(screen.getByTestId("way")).toBeInTheDocument();
    says(fill(P.status.few, { n: "2", left: "25.00" }));
    setSlider(P.points, "13");
    expect(screen.queryByTestId("way")).not.toBeInTheDocument();
    says(fill(P.status.touch, { n: "13", corners: "3" }));
  });

  it("says what the copies do at every setting, and keeps them touching from polygon to polygon", async () => {
    renderWithProviders(<ChaosgamePage />);
    await game();
    setSlider(P.points, "1000");
    const n = formatNumber(1000, 0, "en");
    choose(P.shapes["4"]);
    says(fill(P.status.full, { n, corners: "4" }));
    choose(P.shapes["5"]);
    expect(sliderText(P.share)).toContain("0.618");
    says(fill(P.status.touch, { n, corners: "5" }));
    setSlider(P.share, "0.5");
    says(fill(P.status.overlap, { n, corners: "5" }));
    setSlider(P.share, "0.7");
    says(fill(P.status.apart, { n, corners: "5" }));
    press(P.touch);
    says(fill(P.status.touch, { n, corners: "5" }));
    choose(P.draws.no_repeat);
    says(fill(P.status.no_repeat, { n, corners: "5" }));
    choose(P.draws.in_turn);
    says(fill(P.status.in_turn, { n, corners: "5" }));
  });

  it("runs faster and faster up to ten thousand, and starts over", async () => {
    renderWithProviders(<ChaosgamePage />);
    await game();
    press(PLAY.start);
    run(15);
    const before = points();
    expect(before).toBeGreaterThan(0);
    // The last jumps by hand: every frame up to there would be drawn.
    setSlider(P.points, "9900");
    press(PLAY.run);
    run(4);
    says(fill(P.status.touch, { n: many, corners: "3" }));
    expect(screen.getByRole("button", { name: P.one })).toBeDisabled();
    press(PLAY.restart);
    expect(points()).toBeLessThan(5);
  }, 60_000);

  it("leaves a number of jumps alone while it is typed", async () => {
    renderWithProviders(<ChaosgamePage />);
    await game();
    press(PLAY.start);
    run(5);
    const field = screen.getByRole("textbox", { name: P.points });
    act(() => field.focus());
    fireEvent.change(field, { target: { value: "77" } });
    run(5);
    expect(field).toHaveValue("77");
    act(() => field.blur());
    run(5);
    expect(points()).toBe(77);
  });

  it("draws other corners for new draws, the same number of them", async () => {
    renderWithProviders(<ChaosgamePage />);
    await game();
    setSlider(P.points, "50");
    const before = drawn();
    press(P.other);
    expect(drawn()).not.toEqual(before);
    expect(points()).toBe(50);
  });

  it("sets up a case", async () => {
    renderWithProviders(<ChaosgamePage />);
    await game();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[4]));
    await waitFor(() => says(fill(P.status.touch, { n: many, corners: "6" })));
    act(() => fireEvent.click(buttons[5]));
    await waitFor(() => says(fill(P.status.in_turn, { n: many, corners: "3" })));
  }, 60_000);

  it("previews the triangle, no controls", async () => {
    renderWithProviders(<ChaosgamePreview paused />);
    expect(await game()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

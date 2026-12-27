/**
 * The followed balls' page against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings and every equation explained; a whole run on faked frames, one ball named
 * wrongly, its result told and drawn on the model's chart; Stop; the model's look going round to the end; the
 * sliders; the check cases' "Set it up"; the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { tracks } from "./simulate/trackballs";
import { TrackballsPage, TrackballsPreview } from "./trackballs-page";

const T = E.trackballs;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const status = () => document.querySelector("p[role=status]")?.textContent ?? "";
const says = () => screen.getByTestId("model-says").textContent;
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
/** The first run's balls where they stop, from left to right: the boxes are numbered so. */
const STOPPED = tracks({ balls: 10, targets: 4, speed: 4, look_ms: 70 }, 1989).at(-1)!;
const boxOf = (ball: number) => String(1 + STOPPED.filter(([x]) => x < STOPPED[ball - 1][0]).length);
const tick = (ball: number) =>
  act(() => {
    fireEvent.keyDown(screen.getByRole("checkbox", { name: fill(T.ball, { n: boxOf(ball) }) }), { key: "Enter" });
  });
const mean = (held: string, n: string) => fill(T.play.mean, { runs: "40", held, n });
/** The visitor's field, then the model's. */
const fields = () => screen.findAllByRole("img", { name: T.view_field });

/** Frames of 50 ms, run by hand. */
function fakeFrames() {
  let now = 0;
  let frames: FrameRequestCallback[] = [];
  vi.spyOn(performance, "now").mockImplementation(() => now);
  vi.spyOn(window, "requestAnimationFrame").mockImplementation((frame) => frames.push(frame));
  vi.spyOn(window, "cancelAnimationFrame").mockImplementation(() => {});
  return (count: number) => {
    for (let i = 0; i < count; i++) {
      act(() => {
        now += 50;
        const due = frames;
        frames = [];
        for (const frame of due) frame(now);
      });
    }
  };
}

beforeEach(() => {
  mockExperiments();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("the followed balls", () => {
  it("draws both fields and both charts, every equation explained", async () => {
    renderWithProviders(<TrackballsPage />);
    const [mine, model] = await fields();
    expect(within(mine).getAllByTestId("marked")).toHaveLength(4);
    expect(within(mine).queryByTestId("ringed")).not.toBeInTheDocument();
    expect(within(model).getAllByTestId("ringed")).toHaveLength(4);
    for (const name of [T.view_kept, T.view_limit]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Three in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    expect(status()).toBe(fill(T.run.status.idle, { n: "4" }));
    expect(says()).toBe(mean("2.9", "4"));
  });

  it("takes a run from the marks to the result", { timeout: 180_000 }, async () => {
    const run = fakeFrames();
    renderWithProviders(<TrackballsPage />);
    await fields();
    press(T.run.start);
    expect(status()).toBe(fill(T.run.status.shown, { n: "4" }));
    run(55);
    expect(status()).toBe(fill(T.run.status.moving, { n: "4" }));
    const [mine] = await fields();
    expect(within(mine).queryByTestId("marked")).not.toBeInTheDocument();
    run(165);
    const picking = (picked: string) => fill(T.run.status.picking, { picked, n: "4" });
    expect(status()).toBe(picking("0"));
    expect(screen.getByRole("button", { name: T.run.solve })).toBeDisabled();
    // A ball named and taken back; a fifth is not taken.
    for (const ball of [1, 2, 9, 9, 3, 10, 4]) tick(ball);
    expect(status()).toBe(picking("4"));
    expect(screen.getByRole("checkbox", { name: fill(T.ball, { n: boxOf(4) }) })).not.toBeChecked();
    press(T.run.solve);
    expect(status()).toBe(fill(T.run.status.some, { right: "3", n: "4", k: "2.8" }));
    expect(screen.getAllByTestId("mine")).toHaveLength(1);
    // At another speed the run cannot be compared.
    setSlider(T.run.speed, "8");
    await waitFor(() => expect(screen.queryByTestId("mine")).not.toBeInTheDocument());
    expect(status()).toBe(fill(T.run.status.idle, { n: "4" }));
  });

  it("stops at once", async () => {
    renderWithProviders(<TrackballsPage />);
    await fields();
    press(T.run.start);
    press(T.run.stop);
    expect(status()).toBe(fill(T.run.status.idle, { n: "4" }));
    expect(screen.queryByRole("checkbox")).not.toBeInTheDocument();
  });

  it("lets the model's look go round to the end, where it has lost one", { timeout: 180_000 }, async () => {
    const run = fakeFrames();
    renderWithProviders(<TrackballsPage />);
    await fields();
    press("Start");
    run(20);
    expect(says()).toBe(fill(T.play.now, { held: "4", n: "4" }));
    // Slowed four times: eight seconds take 32.
    run(640);
    expect(says()).toBe(fill(T.play.end, { held: "3", n: "4" }));
    press(T.play.again);
    expect(says()).toBe(mean("2.9", "4"));
  });

  it("follows the sliders and sets up the check cases", { timeout: 180_000 }, async () => {
    renderWithProviders(<TrackballsPage />);
    await fields();
    setSlider(T.run.targets, "8");
    // Eight of ten, in both fields.
    await waitFor(() => expect(screen.getAllByTestId("marked")).toHaveLength(16));
    setSlider(T.run.balls, "5");
    await waitFor(() => expect(status()).toBe(fill(T.run.status.idle, { n: "3" })));
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    await waitFor(() => expect(says()).toBe(mean("8.0", "8")));
    act(() => fireEvent.click(buttons[4]));
    await waitFor(() => expect(says()).toBe(mean("2.9", "4")));
  });

  it("previews the model at work, no controls", async () => {
    renderWithProviders(<TrackballsPreview paused />);
    const [view] = await fields();
    expect(within(view).getAllByTestId("marked")).toHaveLength(4);
    expect(within(view).getByTestId("at")).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

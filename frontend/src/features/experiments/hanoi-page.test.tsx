/**
 * The tower of Hanoi's page against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the board, the counter, the chart and
 * the trick's drawing, every equation explained; the exhibit's five discs, 31
 * moves at the least; a disc lifted and set down from the keyboard, a peg with
 * nothing to lift, a larger disc refused on a smaller; the shortest way move by
 * move to the end, the only one so short; the check cases' "Set it up" (move
 * 216 of eight discs, the scrambled tower 13 moves from the middle peg); the
 * legend's sixty-four counted exactly, 42.4 times the universe; Lucas's eight
 * in 4.25 minutes; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { HanoiPage, HanoiPreview } from "./hanoi-page";
import { useTried } from "./tried";

const H = E.hanoi;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
/** The play's line under its controls, and the count's. */
const statuses = () => screen.getAllByRole("status").map((element) => element.textContent ?? "");
const status = () => statuses().find((text) => !text.startsWith("Discs:"));
const counted = () => statuses().find((text) => text.startsWith("Discs:"));
const peg = (name: string) => screen.getByRole("button", { name: new RegExp(`^Peg ${name},`) });
const tap = (name: string) => act(() => fireEvent.keyDown(peg(name), { key: "Enter" }));
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const scene = () => screen.findByRole("group", { name: H.view_scene });

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
  // jsdom has no matchMedia; here it answers as a reader's browser who asked for reduced motion.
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
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("the tower of Hanoi", () => {
  it("draws the board, the counter, the chart and the trick, every equation explained, five discs on peg A", async () => {
    renderWithProviders(<HanoiPage />);
    await scene();
    for (const view of [H.view_counter, H.view_chart, H.view_trick]) {
      expect(screen.getByRole("img", { name: view })).toBeInTheDocument();
    }
    // Seven in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(14);
    expect(status()).toBe(H.play.status.start);
    expect(peg("A")).toHaveAccessibleName(fill(H.peg, { peg: "A", discs: "5" }));
    expect(screen.getByText(fill(H.play.counter, { made: "0", least: "31" }))).toBeInTheDocument();
    expect(screen.getByText(fill(H.counter.step, { step: "0", least: "31" }))).toBeInTheDocument();
    expect(screen.getByText(H.model.least_numbers)).toBeInTheDocument();
    expect(screen.getByText(H.sweet.numbers)).toBeInTheDocument();
  });

  it("lifts a disc and sets it down from the keyboard, and refuses an empty peg and a larger disc on a smaller", async () => {
    renderWithProviders(<HanoiPage />);
    await scene();
    tap("B");
    expect(status()).toBe(fill(H.play.status.empty, { peg: "B" }));
    tap("A");
    expect(status()).toBe(fill(H.play.status.lifted, { disc: "1" }));
    tap("C");
    expect(status()).toBe(fill(H.play.status.on_way, { step: "1", least: "31", left: "30", peg: "C" }));
    tap("A");
    tap("C");
    expect(status()).toBe(fill(H.play.status.larger, { disc: "2", under: "1" }));
    // The second disc to the middle, still on the way; the smallest back onto the third: off it, 29 left to C.
    tap("A");
    tap("B");
    expect(status()).toBe(fill(H.play.status.on_way, { step: "2", least: "31", left: "29", peg: "C" }));
    tap("C");
    tap("A");
    expect(status()).toBe(fill(H.play.status.off_way, { left: "29", peg: "C" }));
  });

  it("takes the shortest way move by move: 31 moves, the only one so short", async () => {
    renderWithProviders(<HanoiPage />);
    await scene();
    for (let m = 0; m < 31; m++) press(H.play.step);
    await waitFor(() => expect(status()).toBe(fill(H.play.status.solved_least, { made: "31" })));
    expect(screen.getByRole("button", { name: H.play.step })).toBeDisabled();
    expect(screen.getByText(fill(H.play.counter, { made: "31", least: "31" }))).toBeInTheDocument();
  });

  it("sets up move 216 of eight discs and the scrambled tower 13 moves from the middle peg", async () => {
    renderWithProviders(<HanoiPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[2]));
    await waitFor(() =>
      expect(status()).toBe(fill(H.play.status.on_way, { step: "216", least: "255", left: "39", peg: "C" })),
    );
    expect(screen.getByText(fill(H.counter.step, { step: "216", least: "255" }))).toBeInTheDocument();
    act(() => fireEvent.click(buttons[5]));
    await waitFor(() => expect(status()).toBe(fill(H.play.status.off_way, { left: "13", peg: "B" })));
    expect(screen.getByText(H.counter.off)).toBeInTheDocument();
  });

  it("counts the legend's sixty-four exactly, 42.4 times the universe, and Lucas's eight in 4.25 minutes", async () => {
    renderWithProviders(<HanoiPage />);
    await scene();
    const legend = fill(H.count.status, {
      n: "64",
      moves: "18,446,744,073,709,551,615",
      time: `584.5 ${H.count.units.billion_years}`,
    });
    expect(counted()).toBe(`${legend} ${fill(H.count.beyond.universe, { times: "42.4" })}`);
    const sliders = screen.getAllByRole("slider", { name: H.count.discs });
    act(() => fireEvent.change(sliders[sliders.length - 1], { target: { value: "8" } }));
    const eight = fill(H.count.status, { n: "8", moves: "255", time: `4.25 ${H.count.units.minutes}` });
    await waitFor(() => expect(counted()).toBe(`${eight} ${H.count.beyond.minute}`));
  });

  it("sets a new tower of three discs, 7 moves at the least", async () => {
    renderWithProviders(<HanoiPage />);
    await scene();
    tap("A");
    tap("C");
    setSlider(H.play.tempo, "5");
    const sliders = screen.getAllByRole("slider", { name: H.play.discs });
    act(() => fireEvent.change(sliders[0], { target: { value: "3" } }));
    await waitFor(() => expect(screen.getByText(fill(H.play.counter, { made: "0", least: "7" }))).toBeInTheDocument());
    expect(status()).toBe(H.play.status.start);
  });

  it("previews the shortest way, no controls", async () => {
    renderWithProviders(<HanoiPreview paused />);
    expect(await screen.findByRole("img", { name: H.view_scene })).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

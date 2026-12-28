/**
 * The page "How long is a minute?" against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the
 * drawings and every equation explained; a press too early, one too late with sums, one that is right, Stop, and a run left alone;
 * the model's sliders and its two clocks; the check cases' "Set it up"; the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { OneminutePage, OneminutePreview } from "./oneminute-page";

const C = E.oneminute;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The two cards' own lines: the run's first, then the model's. */
const statuses = () => [...document.querySelectorAll("p[role=status]")].map((line) => line.textContent ?? "");
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string | RegExp) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const presses = () => screen.findByRole("img", { name: C.view_presses });

/** The browser's clock, set by hand. */
let now = 0;
const clockAt = (seconds: number) => {
  now = 1000 * seconds;
};

beforeEach(() => {
  mockExperiments();
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});

/** The page with its clock in the test's hand once it stands. */
async function standing() {
  renderWithProviders(<OneminutePage />);
  await presses();
  clockAt(5);
  vi.spyOn(performance, "now").mockImplementation(() => now);
}

describe("a minute without a clock", () => {
  it("draws the presses, the clocks and the trick, every equation explained", async () => {
    renderWithProviders(<OneminutePage />);
    await presses();
    for (const name of [C.view_clocks, C.view_pace]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    expect(screen.getAllByTestId("course")).toHaveLength(3);
    expect(screen.getAllByTestId("studied")).toHaveLength(2);
    // None of the visitor's yet; the model's clocks stand at their end, its press fallen.
    expect(screen.queryByTestId("press")).not.toBeInTheDocument();
    expect(screen.getByTestId("pressed")).toBeInTheDocument();
    // Three in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(10);
    const early = fill(C.play.status.early, { press: "54.1", target: "60", low: "48.7", high: "59.5" });
    expect(statuses()).toEqual([C.run.status.idle, early]);
  });

  it("times a press while only waiting, and says which way it was off", async () => {
    await standing();
    press(C.run.start);
    expect(statuses()[0]).toBe(fill(C.run.status.on_waiting, { target: "60" }));
    // The large button has the focus, so that the space bar presses it.
    expect(screen.getByRole("button", { name: C.run.pad })).toHaveFocus();
    clockAt(57);
    press(C.run.pad);
    expect(statuses()[0]).toBe(fill(C.run.status.early, { pressed: "52.0", off: "8.0" }));
    expect(within(await presses()).getAllByTestId("press")).toHaveLength(1);
    press(C.run.start);
    clockAt(57 + 60.02);
    press(C.run.pad);
    expect(statuses()[0]).toBe(fill(C.run.status.exact, { pressed: "60.0" }));
    expect(within(await presses()).getAllByTestId("press")).toHaveLength(2);
  });

  it("asks sums meanwhile, and counts those that were right", async () => {
    await standing();
    pick(C.run.kinds.busy);
    pick(/^30/);
    press(C.run.start);
    expect(statuses()[0]).toBe(fill(C.run.status.on_busy, { target: "30" }));
    for (let i = 0; i < 3; i++) {
      const [, a, b] = /^(\d) \+ (\d) = \?$/.exec(screen.getByText(/^\d \+ \d = \?$/).textContent ?? "") ?? [];
      const right = String(Number(a) + Number(b));
      const answers = screen.getAllByRole("button", { name: /^\d+$/ });
      expect(answers).toHaveLength(2);
      const wanted = answers.filter((answer) => (answer.textContent === right) === i < 2);
      act(() => fireEvent.click(wanted[0]));
    }
    clockAt(5 + 33);
    press(C.run.pad);
    expect(statuses()[0]).toBe(fill(C.run.status.late, { pressed: "33.0", off: "3.0" }));
    expect(screen.getByText(fill(C.run.of_sums, { all: "3" }))).toBeInTheDocument();
    // At another time asked for there is no press yet.
    pick(/^90/);
    expect(statuses()[0]).toBe(C.run.status.idle);
    expect(screen.queryByTestId("press")).not.toBeInTheDocument();
  });

  it("stops at once, and ends a run that is left alone", async () => {
    await standing();
    press(C.run.start);
    press(C.run.stop);
    expect(statuses()[0]).toBe(C.run.status.idle);
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    press(C.run.start);
    act(() => void vi.advanceTimersByTime(240_100));
    expect(statuses()[0]).toBe(fill(C.run.status.out, { target: "60" }));
    expect(screen.queryByTestId("press")).not.toBeInTheDocument();
  });

  it("follows the model's settings: a slow clock, a right one, and counting", async () => {
    renderWithProviders(<OneminutePage />);
    await presses();
    setSlider(C.play.inner_s.replaceAll("\u00a0", " "), "55");
    const late = fill(C.play.status.late, { press: "65.5", target: "60", low: "58.9", high: "72.0" });
    await waitFor(() => expect(statuses()[1]).toBe(late));
    setSlider(C.play.inner_s.replaceAll("\u00a0", " "), "60");
    const exact = fill(C.play.status.exact, { press: "60.0", low: "54.0", high: "66.0" });
    await waitFor(() => expect(statuses()[1]).toBe(exact));
    pick(C.play.ways.count);
    const surer = fill(C.play.status.exact, { press: "60.0", low: "59.2", high: "60.8" });
    await waitFor(() => expect(statuses()[1]).toBe(surer));
  });

  it("sets up the check cases", async () => {
    renderWithProviders(<OneminutePage />);
    await presses();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    const scalar = fill(C.play.status.exact, { press: "20.0", low: "18.0", high: "22.0" });
    await waitFor(() => expect(statuses()[1]).toBe(scalar));
    act(() => fireEvent.click(buttons[5]));
    const counted = fill(C.play.status.early, { press: "54.1", target: "60", low: "53.4", high: "54.8" });
    await waitFor(() => expect(statuses()[1]).toBe(counted));
  });

  it("previews the two clocks, no controls", async () => {
    renderWithProviders(<OneminutePreview paused />);
    const view = await screen.findByRole("img", { name: C.view_clocks });
    // At the start: nothing counted, nothing pressed.
    expect(within(view).getAllByTestId("clock")).toHaveLength(2);
    expect(within(view).queryByTestId("pressed")).not.toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

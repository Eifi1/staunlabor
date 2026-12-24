/**
 * The machine of four rules against a mocked engine whose defaults are the
 * real engine's (`src/test/experiments.ts`), the machine itself the port's
 * (held to the engine by `simulate.test.ts`): the drawings and every equation
 * explained; a machine stepped and run to its end; the tape written on
 * beforehand; a rule and the number of cards changed; "Does it ever stop?";
 * the map of all machines of two cards; the check cases' "Set it up"; and the
 * preview.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { E, legends, mockExperiments } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { MACHINES } from "./simulate/turing";
import { onward, setOut } from "./turing-history";
import { TuringPage, TuringPreview } from "./turing-page";

const X = E.turing;
const P = X.play;
const fill = (line: string, values: Record<string, string | number>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, String(value)), line);
/** The line under the two cards' controls: the machine's, then the map's. */
const status = (card: 0 | 1) =>
  screen
    .getAllByRole("status")
    .map((s) => s.textContent ?? "")
    .filter(Boolean)[card];
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const steps = (count: number) => Array.from({ length: count }).forEach(() => press(P.step));
/** One of a group's choices, the group found by its label. */
const choose = (group: string, name: string) =>
  act(() => fireEvent.click(within(screen.getByRole("radiogroup", { name: group })).getByRole("radio", { name })));
const take = (machine: string) =>
  act(() => fireEvent.change(screen.getByRole("combobox", { name: P.machine }), { target: { value: machine } }));
const stopped = (step: number | string, ones: number | string) => fill(P.status.stopped, { step, ones });
const square = (at: number, symbol: 0 | 1) =>
  screen.getByRole("button", { name: fill(X.tape.square, { at: String(at).replace("-", "−"), symbol }) });
const ready = () => screen.findByRole("group", { name: X.view_tape });

beforeEach(() => mockExperiments());

describe("the machine of four rules", () => {
  it("draws the tape, the way, the map and the laps, every equation explained", async () => {
    renderWithProviders(<TuringPage />);
    await ready();
    for (const name of [X.view_way, X.view_map]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // In the background, which is folded.
    expect(screen.getByLabelText(X.view_laps)).toBeInTheDocument();
    // Five in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    expect(status(0)).toBe(fill(P.status.start, { symbol: 0 }));
  });

  it("goes six steps and stops with four ones, and starts over", async () => {
    renderWithProviders(<TuringPage />);
    await ready();
    steps(1);
    expect(status(0)).toBe(fill(P.status.running, { step: 1, card: "B", symbol: 0 }));
    // Once under way the tape is the machine's: no square to turn.
    expect(screen.queryByRole("group", { name: X.view_tape })).toBeNull();
    steps(5);
    expect(status(0)).toBe(stopped(6, 4));
    expect(screen.getByRole("button", { name: P.step })).toBeDisabled();
    press("Start again");
    expect(status(0)).toBe(fill(P.status.start, { symbol: 0 }));
  });

  it("runs by itself, the champion of three cards to its 21st step", async () => {
    renderWithProviders(<TuringPage />);
    await ready();
    take("three");
    choose(P.rate, "3,000");
    press("Start");
    await waitFor(() => expect(status(0)).toBe(stopped(21, 5)));
  });

  it("counts one on from what the reader writes on the tape", async () => {
    renderWithProviders(<TuringPage />);
    await ready();
    take("next");
    expect(screen.getByText(P.about.next)).toBeInTheDocument();
    // 1011 becomes 0011 with a click on the square furthest to the left: 3 and 1.
    act(() => fireEvent.click(square(-3, 1)));
    expect(screen.getByText(P.about.own)).toBeInTheDocument();
    act(() => fireEvent.keyDown(square(-2, 0), { key: "Enter" }));
    act(() => fireEvent.keyDown(square(-2, 1), { key: " " }));
    steps(3);
    expect(status(0)).toBe(stopped(3, 1));
  });

  it("says whether a machine ever stops, or that it cannot say until it has run to its end", async () => {
    renderWithProviders(<TuringPage />);
    await ready();
    const asked = (machine: string, answer: string) => {
      take(machine);
      expect(screen.queryByText(answer)).toBeNull();
      press(P.ask);
      expect(screen.getByText(answer)).toBeInTheDocument();
    };
    asked("four", fill(X.verdict.stops, { steps: 107 }));
    asked("trail", fill(X.verdict.right, { from: 1, period: 1, shift: 1 }));
    asked("antihydra", fill(X.verdict.unknown, { look: "2,000" }));
    // Seen to stop, it is known to stop, however long it took: here from a tape with two ones on it.
    take("five");
    for (const at of [-6, -5]) act(() => fireEvent.click(square(at, 0)));
    press(P.ask);
    expect(screen.getByText(fill(X.verdict.unknown, { look: "2,000" }))).toBeInTheDocument();
    choose(P.rate, P.rate_most);
    press("Start");
    await waitFor(() => expect(status(0)).toBe(stopped("4,463", 42)));
    expect(screen.getByText(fill(X.verdict.stops, { steps: "4,463" }))).toBeInTheDocument();
  });

  it("changes a rule and the number of cards, a rule that called a card now gone stops", async () => {
    renderWithProviders(<TuringPage />);
    await ready();
    const rule = (card: string, symbol: number, text: string) =>
      screen.getByRole("button", { name: fill(X.cards.rule, { card, symbol, rule: text }) });
    act(() => fireEvent.click(rule("B", 1, "1 → H")));
    choose(X.cards.next, "A");
    expect(rule("B", 1, "1 → A")).toHaveAttribute("aria-pressed", "true");
    press(P.ask);
    // No H anywhere now.
    expect(screen.getByText(X.verdict.no_stop)).toBeInTheDocument();
    choose(X.cards.write, "0");
    choose(X.cards.move, X.cards.left);
    expect(rule("B", 1, "0 ← A")).toBeInTheDocument();
    choose(X.cards.count, "1");
    expect(rule("A", 0, "1 → H")).toBeInTheDocument();
    choose(X.cards.count, "3");
    expect(rule("C", 1, "1 → H")).toBeInTheDocument();
    steps(1);
    expect(status(0)).toBe(stopped(1, 1));
  });

  it("maps all machines of two cards, and takes one up into the play", async () => {
    renderWithProviders(<TuringPage />);
    await ready();
    expect(status(1)).toBe(fill(X.map.stops, { steps: 6 }));
    press(`${X.map.never}: 10,952`);
    expect(status(1)).toBe(X.map.runs_on);
    press("3: 384");
    expect(status(1)).toBe(fill(X.map.stops, { steps: 3 }));
    press(X.map.take);
    steps(3);
    expect(status(0)).toContain(fill(P.status.stopped, { step: 3, ones: "" }).slice(0, -1));
    // jsdom lays nothing out: here a machine is a pixel.
    const map = screen.getByRole("img", { name: X.view_map });
    vi.spyOn(map, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, 144, 144));
    act(() => fireEvent.pointerDown(map, { clientX: 0, clientY: 0 }));
    expect(status(1)).toBe(X.map.runs_on);
  });

  it("sets up the cases: the champion of four cards, and two strokes to copy", async () => {
    renderWithProviders(<TuringPage />);
    await ready();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[2]));
    await waitFor(() => expect(screen.getByRole("combobox", { name: P.machine })).toHaveValue("four"));
    act(() => fireEvent.click(buttons[4]));
    await waitFor(() => expect(square(1, 1)).toBeInTheDocument());
    steps(15);
    expect(status(0)).toBe(stopped(15, 4));
  });

  it("previews the tape, without the controls", async () => {
    renderWithProviders(<TuringPreview paused />);
    await screen.findByRole("img", { name: X.view_tape });
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.queryByRole("status")).toBeNull();
  });
});

describe("the picture of a machine's way", () => {
  it("keeps every step of a short way and at most two hundred rows of a long one", () => {
    const four = { code: MACHINES.four, ones: [] };
    const short = onward(four, setOut(four), 1e6);
    expect([short.rows.length, short.every, short.walk.steps]).toEqual([108, 1, 107]);
    const five = { code: MACHINES.five, ones: [] };
    const long = onward(five, onward(five, setOut(five), 12_345), 87_655);
    expect(long.walk.steps).toBe(100_000);
    expect(long.rows.length).toBeLessThanOrEqual(200);
    expect(long.rows.length).toBe(Math.floor(100_000 / long.every) + 1);
    // Held in the middle or not: the same rows.
    expect(onward(five, setOut(five), 100_000)).toEqual(long);
  });
});

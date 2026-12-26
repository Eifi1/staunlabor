/**
 * The page on the words of a list against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the drawings
 * and every equation explained; the end's lead shrinking with the pause; a list shown, typed back and put right; the pause with
 * counting; Stop; the measured lists and the check cases' "Set it up"; the preview.
 *
 * The clock is a faked one: a list lasts half a minute. The lists are drawn from a held seed.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { drawn, figures, type Setup } from "./simulate/wordlist";
import { WordlistPage, WordlistPreview } from "./wordlist-page";

const S = E.wordlist;
const WORDS = S.words.split("|");
const PAGE: Setup = { words: 15, pace_s: 2, pause_s: 0, place: 8 };
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The two cards' own lines: the test's first, then the model's. */
const statuses = () => [...document.querySelectorAll("p[role=status]")].map((line) => line.textContent ?? "");
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const card = () => screen.findByRole("img", { name: S.view_run });
/** Lets time go by, face by face: each sets a timer of its own once it is drawn. */
const wait = (until: () => boolean) => {
  for (let k = 0; k < 80 && !until(); k++) act(() => vi.advanceTimersByTime(2000));
};
const type = (words: string) => {
  act(() => fireEvent.change(screen.getByRole("textbox", { name: S.run.field }), { target: { value: words } }));
  press(S.run.add);
};
const told = (n: number, start: number, middle: number, end: number) =>
  fill(S.run.status.told, {
    n: String(n),
    all: "15",
    start: String(start),
    middle: String(middle),
    end: String(end),
    ends: "4",
    between: "7",
  });
/** What the model's line says of a list. */
const says = (key: "now" | "fading" | "gone", setup: Setup) => {
  const f = figures(setup);
  const percent = (share: number) => (100 * share).toFixed(0);
  const values = { start: percent(f.start), middle: percent(f.middle), end: percent(f.end) };
  return fill(S.play.status[key], { ...values, pause: String(setup.pause_s) });
};

beforeEach(() => {
  mockExperiments();
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("the words of a list", () => {
  it("draws the card, the model's list and the measured pause, every equation explained", async () => {
    renderWithProviders(<WordlistPage />);
    await card();
    for (const name of [S.view_curve, S.view_pause]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Three in the background, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    expect(statuses()).toEqual([S.run.status.idle, says("now", PAGE)]);
    // Murdock's fifteen words stand beside the model's.
    expect(screen.getAllByTestId("measured")).toHaveLength(15);
  });

  it("lets the end's lead shrink and go as the pause grows", async () => {
    renderWithProviders(<WordlistPage />);
    await card();
    setSlider(S.play.pause, "4");
    await waitFor(() => expect(statuses()[1]).toBe(says("fading", { ...PAGE, pause_s: 4 })));
    expect(screen.queryByTestId("measured")).not.toBeInTheDocument();
    setSlider(S.play.pause, "30");
    await waitFor(() => expect(statuses()[1]).toBe(says("gone", { ...PAGE, pause_s: 30 })));
  });

  it("keeps the word looked at inside a list that gets shorter", async () => {
    renderWithProviders(<WordlistPage />);
    await card();
    setSlider(S.play.place, "15");
    await screen.findByText(fill(S.play.word_title, { place: "15" }));
    setSlider(S.play.words, "10");
    expect(await screen.findByText(fill(S.play.word_title, { place: "10" }))).toBeInTheDocument();
  });

  it("shows a list, takes the words back in any order and lets the reader put one right", async () => {
    renderWithProviders(<WordlistPage />);
    const drawing = await card();
    vi.spyOn(Math, "random").mockReturnValue(0);
    vi.useFakeTimers();
    press(S.run.start);
    const list = drawn(0, 0).map((word) => WORDS[word]);
    expect(statuses()[0]).toBe(S.run.status.show);
    act(() => vi.advanceTimersByTime(1000));
    expect(within(drawing).getByText(list[0])).toBeInTheDocument();
    wait(() => statuses()[0] !== S.run.status.show);
    expect(statuses()[0]).toBe(S.run.status.recall);
    // The last one in capitals, the first with an article, one of the middle twice, and one that was never shown.
    type(`${list[14].toUpperCase()}, the ${list[0]}`);
    type(`${list[7]}; ${list[7]}`);
    type("xylophone");
    press(S.run.done);
    expect(statuses()[0]).toBe(told(3, 1, 1, 1));
    expect(screen.getByText(fill(S.run.strange, { words: "xylophone" }))).toBeInTheDocument();
    expect(screen.getByTestId("places-now").querySelectorAll("rect")).toHaveLength(15);
    // A word misspelt: the reader counts it himself.
    press(`2 ${list[1]}`);
    expect(statuses()[0]).toBe(told(4, 2, 1, 1));
    expect(screen.getByRole("button", { name: `2 ${list[1]} ✓` })).toHaveAttribute("aria-pressed", "true");
  });

  it("asks for counting before the words, and stops at any moment", async () => {
    renderWithProviders(<WordlistPage />);
    const drawing = await card();
    vi.spyOn(Math, "random").mockReturnValue(0);
    vi.useFakeTimers();
    act(() => fireEvent.click(screen.getByRole("radio", { name: S.run.mode_pause })));
    press(S.run.start);
    wait(() => statuses()[0] !== S.run.status.show);
    expect(statuses()[0]).toBe(S.run.status.pause);
    expect(within(drawing).getByText(/− 3 − 3/)).toBeInTheDocument();
    wait(() => statuses()[0] !== S.run.status.pause);
    expect(statuses()[0]).toBe(S.run.status.recall);
    press(S.run.stop);
    expect(statuses()[0]).toBe(S.run.status.idle);
    expect(screen.queryByTestId("places-pause")).not.toBeInTheDocument();
  });

  it("sets up a measured list and a check case", async () => {
    renderWithProviders(<WordlistPage />);
    await card();
    press(fill(S.play.list_pause, { words: "20", pause: "30" }));
    await waitFor(() => expect(screen.getAllByTestId("measured")).toHaveLength(20));
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    await waitFor(() => expect(statuses()[1]).toBe(says("now", PAGE)));
  });

  it("previews the model's list, no controls", async () => {
    renderWithProviders(<WordlistPreview paused />);
    expect(await screen.findByRole("img", { name: S.view_curve })).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

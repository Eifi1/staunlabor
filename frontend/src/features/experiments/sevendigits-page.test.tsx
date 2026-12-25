/**
 * The page "How much fits into the head" against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings and every equation explained; ten digits one by one three
 * too many, in groups four pieces; a list shown a second a digit, typed back by the keyboard and by the
 * pad, a mistake told, Stop; a whole run without a mistake; the check cases' "Set it up"; the preview.
 *
 * The clock is a faked one: a list of twenty digits lasts twenty seconds.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { SevendigitsPage, SevendigitsPreview } from "./sevendigits-page";
import { drawn } from "./simulate/sevendigits";

const S = E.sevendigits;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The two cards' own lines: the test's first, then the count's. */
const statuses = () => [...document.querySelectorAll("p[role=status]")].map((line) => line.textContent ?? "");
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const key = (code: string, name = code) => act(() => fireEvent.keyDown(window, { code, key: name }));
const run = () => screen.findByRole("img", { name: S.view_run });
/** Lets the whole list go by: every face of the card sets a timer of its own once it is drawn. */
const watch = () => {
  for (let k = 0; k < 60 && statuses()[0] === S.run.status.show; k++) {
    act(() => vi.advanceTimersByTime(3000));
  }
};
const over = (pieces: number, slots: number) =>
  fill(S.play.status.over, { pieces: String(pieces), slots: String(slots), over: String(pieces - slots) });
const fits = (pieces: number, slots: number) =>
  fill(S.play.status.fits, { pieces: String(pieces), slots: String(slots) });

beforeEach(() => {
  mockExperiments();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("how much fits into the head", () => {
  it("draws the card, the count and the spans found, every equation explained", async () => {
    renderWithProviders(<SevendigitsPage />);
    await run();
    for (const name of [S.view_count, S.view_spans]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // Three in the background, one in the trick, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    expect(statuses()).toEqual([S.run.status.idle, over(10, 7)]);
    expect(screen.getAllByTestId("outside")).toHaveLength(3);
  });

  it("makes four pieces of ten digits in threes, which even four places hold", async () => {
    renderWithProviders(<SevendigitsPage />);
    await run();
    setSlider(S.play.group, "3");
    await waitFor(() => expect(statuses()[1]).toBe(fits(4, 7)));
    expect(screen.queryByTestId("outside")).not.toBeInTheDocument();
    setSlider(S.play.slots, "4");
    await waitFor(() => expect(statuses()[1]).toBe(fits(4, 4)));
  });

  it("shows a list, takes it back by keyboard or pad, tells a mistake and stops", async () => {
    renderWithProviders(<SevendigitsPage />);
    const card = await run();
    vi.useFakeTimers();
    press(S.run.start);
    expect(statuses()[0]).toBe(S.run.status.show);
    expect(within(card).getByText(fill(S.run.progress, { n: "1", all: "10" }))).toBeInTheDocument();
    const first = drawn(1956, 5, 10);
    act(() => vi.advanceTimersByTime(800));
    expect(within(card).getByText(String(first[0]))).toBeInTheDocument();
    watch();
    expect(statuses()[0]).toBe(fill(S.run.status.type, { n: "5" }));
    // One digit too many is not taken, and Backspace takes back the last one.
    key("Digit1");
    key("Backspace");
    for (const digit of first) key(`Digit${digit}`);
    key("Digit1");
    key("Enter");
    expect(statuses()[0]).toBe(S.run.status.right);
    press(S.run.next);
    watch();
    // The second list is two longer; the pad types it, its first digit wrong.
    const second = drawn(1957, 7, 10);
    expect(statuses()[0]).toBe(fill(S.run.status.type, { n: "7" }));
    expect(screen.getByRole("button", { name: S.run.ok })).toBeDisabled();
    second.forEach((digit, k) => press(String(k === 0 ? (digit + 1) % 10 : digit)));
    press(S.run.ok);
    expect(statuses()[0]).toBe(S.run.status.wrong);
    press(S.run.stop);
    expect(statuses()[0]).toBe(S.run.status.idle);
    expect(screen.queryByTestId("lengths-single")).not.toBeInTheDocument();
  });

  it("runs ten lists and says where right and wrong took turns", { timeout: 180_000 }, async () => {
    renderWithProviders(<SevendigitsPage />);
    await run();
    vi.useFakeTimers();
    press(S.run.start);
    // A visitor who always knows seven digits and never eight.
    for (const [k, length] of [5, 7, 9, 8, 7, 8, 7, 8, 7, 8].entries()) {
      watch();
      expect(statuses()[0]).toBe(fill(S.run.status.type, { n: String(length) }));
      const list = drawn(1956 + k, length, 10);
      list.forEach((digit, at) => key(`Numpad${at === 0 && length > 7 ? (digit + 1) % 10 : digit}`));
      key("Enter");
      key("Enter");
    }
    expect(statuses()[0]).toBe(`${fill(S.run.status.found, { span: "7.6" })} ${S.run.status.other_single}`);
    expect(screen.getByText(fill(S.run.spread, { low: "7.5", high: "8.0" }))).toBeInTheDocument();
    expect(screen.getByTestId("lengths-single").querySelectorAll("circle")).toHaveLength(10);
  });

  it("sets up Smith's groups of three and the telephone number", async () => {
    renderWithProviders(<SevendigitsPage />);
    await run();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    await waitFor(() => expect(statuses()[1]).toBe(fits(12, 12)));
    expect(screen.getByRole("radio", { name: S.play.kinds.binary })).toBeChecked();
    act(() => fireEvent.click(buttons[0]));
    await waitFor(() => expect(statuses()[1]).toBe(fits(4, 7)));
  });

  it("previews the count, no controls", async () => {
    renderWithProviders(<SevendigitsPreview paused />);
    expect(await screen.findByRole("img", { name: S.view_count })).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

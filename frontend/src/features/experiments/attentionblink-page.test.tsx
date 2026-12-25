/**
 * The page "The blind moment" against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings and every equation explained; a row shown ten signs a second, both digits
 * typed by the pad and by the keyboard, one of them wrong, Stop and the wiping; a row whose sign the screen left out;
 * a whole run in which the second digit is missed three signs on; the model's sliders; the check cases' "Set it up"; the
 * preview; and the signs' spot, smaller than WCAG's.
 *
 * The timeouts are faked and the frames run by hand: a run of 24 rows lasts some two minutes.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { AttentionblinkPage, AttentionblinkPreview } from "./attentionblink-page";
import { row, session, type Row } from "./simulate/attentionblink";

const T = E.attentionblink;
const S = T.run.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The test's own line: the first of the page's. */
const status = () => document.querySelector("p[role=status]")?.textContent ?? "";
const says = () => screen.getByTestId("model-says").textContent;
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const card = () => screen.findByRole("img", { name: T.view_run });
const waits = (wait: string, seen: string) => fill(T.play.status.waits, { wait, seen, alone: "75" });

/** The page's first run: its gaps, and its rows, each a seed further. */
const FIRST_SEED = 1992;
const GAPS = session(FIRST_SEED, 24);
const rowAt = (k: number) => row(FIRST_SEED + k, GAPS[k]);
const digitsOf = ({ signs, first, gap }: Row) => [signs[first], signs[first + gap]];
const wrongFor = (digits: readonly string[]) => [..."23456789"].find((digit) => !digits.includes(digit))!;
const type = (digit: string) =>
  act(() =>
    fireEvent.click(within(screen.getByRole("group", { name: T.run.pad })).getByRole("button", { name: digit })),
  );

/** The timeouts faked and the frames held back: `frame(ms)` runs the next one, so much later. */
function clock() {
  let now = 0;
  let frames: FrameRequestCallback[] = [];
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  vi.spyOn(window, "requestAnimationFrame").mockImplementation((frame) => frames.push(frame));
  vi.spyOn(window, "cancelAnimationFrame").mockImplementation(() => {
    frames = [];
  });
  const frame = (ms: number) =>
    act(() => {
      now += ms;
      const due = frames;
      frames = [];
      for (const run of due) run(now);
    });
  const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms));
  /** The cross, then the whole row, in frames of 50 ms. */
  const watch = () => {
    wait(900);
    for (let k = 0; k < 60 && status() === S.row; k++) frame(50);
  };
  return { frame, wait, watch };
}

beforeEach(() => {
  mockExperiments();
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("the blind moment", () => {
  it("draws the card, the row and the curves, every equation explained", async () => {
    renderWithProviders(<AttentionblinkPage />);
    await card();
    for (const name of [T.view_row, T.view_curve, T.view_parts]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // Four in the background, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    expect(status()).toBe(S.idle);
    expect(says()).toBe(waits("300", "37"));
    expect(screen.getAllByTestId("measured")).toHaveLength(8);
    expect(screen.getAllByTestId("second-lab")).toHaveLength(8);
  });

  it("changes the signs in a spot smaller than WCAG's", async () => {
    renderWithProviders(<AttentionblinkPage />);
    await card();
    const units = Number(screen.getByTestId("sign").getAttribute("font-size"));
    // The card is at most 36rem wide for 400 units; WCAG's spot is a quarter of 341 x 256 CSS pixels.
    expect((units * (36 * 16)) / 400).toBeLessThan(Math.sqrt((341 * 256) / 4));
  });

  it("shows a row, takes both digits and tells which were right", { timeout: 60_000 }, async () => {
    renderWithProviders(<AttentionblinkPage />);
    await card();
    const { frame, wait, watch } = clock();
    press(T.run.start);
    expect(status()).toBe(S.lead);
    expect(screen.getByTestId("sign")).toHaveTextContent("+");
    wait(900);
    expect(status()).toBe(S.row);
    const { signs } = rowAt(0);
    expect(screen.getByTestId("sign")).toHaveTextContent(signs[0]);
    frame(16);
    frame(50);
    expect(screen.getByTestId("sign")).toHaveTextContent(signs[0]);
    frame(50);
    expect(screen.getByTestId("sign")).toHaveTextContent(signs[1]);
    // Nothing is taken while the row runs.
    const digits = digitsOf(rowAt(0));
    type(digits[0]);
    for (let k = 0; k < 60 && status() === S.row; k++) frame(50);
    expect(status()).toBe(S.answer);
    // The second digit first, and it counts once.
    type(digits[1]);
    type(digits[1]);
    expect(status()).toBe(S.answer);
    type(digits[0]);
    expect(status()).toBe(S.both);
    expect(screen.getAllByTestId("hit")).toHaveLength(2);
    wait(1500);
    watch();
    const next = digitsOf(rowAt(1));
    act(() => fireEvent.keyDown(window, { code: `Digit${next[0]}`, key: next[0] }));
    const wrong = wrongFor(next);
    act(() => fireEvent.keyDown(window, { code: `Numpad${wrong}`, key: wrong }));
    expect(status()).toBe(S.one);
    expect(screen.getAllByTestId("miss")).toHaveLength(1);
    press(T.run.stop);
    expect(status()).toBe(S.few);
    press(T.run.wipe);
    expect(status()).toBe(S.idle);
  });

  it("does not count a row in which the screen left a sign out", async () => {
    renderWithProviders(<AttentionblinkPage />);
    await card();
    const { frame, wait } = clock();
    press(T.run.start);
    wait(900);
    frame(16);
    frame(250);
    expect(status()).toBe(S.dropped);
    wait(900);
    expect(status()).toBe(S.row);
    expect(screen.getByTestId("sign")).toHaveTextContent(row(FIRST_SEED + 1, GAPS[0]).signs[0]);
  });

  it("finds the blind moment of someone who misses the second digit three signs on", { timeout: 180_000 }, async () => {
    renderWithProviders(<AttentionblinkPage />);
    await card();
    const { wait, watch } = clock();
    press(T.run.start);
    for (let k = 0; k < GAPS.length; k++) {
      watch();
      const digits = digitsOf(rowAt(k));
      type(digits[0]);
      type(GAPS[k] === 3 ? wrongFor(digits) : digits[1]);
      wait(1500);
    }
    const found = fill(S.found, { near: "0", near_rows: "8", far: "8", far_rows: "8" });
    expect(status()).toBe(`${found} ${S.clear}`);
    expect(screen.getAllByTestId("span")).toHaveLength(3);
  });

  it("follows the model's sliders", async () => {
    renderWithProviders(<AttentionblinkPage />);
    await card();
    setSlider(T.play.gap, "1");
    await waitFor(() => expect(says()).toBe(fill(T.play.status.slips, { slip: "50", seen: "49", alone: "75" })));
    setSlider(T.play.gap, "8");
    await waitFor(() => expect(says()).toBe(fill(T.play.status.free, { seen: "75" })));
    expect(screen.queryByTestId("trace")).not.toBeInTheDocument();
    setSlider(T.play.busy, "0");
    await waitFor(() => expect(says()).toBe(fill(T.play.status.never, { alone: "75" })));
    expect(screen.queryByTestId("busy")).not.toBeInTheDocument();
  });

  it("sets up the check cases", async () => {
    renderWithProviders(<AttentionblinkPage />);
    await card();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    // Three signs of 92.86 ms: 321 ms to wait, 35 % kept.
    act(() => fireEvent.click(buttons[1]));
    await waitFor(() => expect(says()).toBe(waits("321", "35")));
    act(() => fireEvent.click(buttons[4]));
    await waitFor(() => expect(says()).toBe(fill(T.play.status.never, { alone: "75" })));
    act(() => fireEvent.click(buttons[5]));
    await waitFor(() => expect(says()).toBe(waits("300", "37")));
  });

  it("previews the model's row, no controls and no sign that changes", async () => {
    renderWithProviders(<AttentionblinkPreview paused />);
    expect(await screen.findByRole("img", { name: T.view_row })).toBeInTheDocument();
    expect(screen.queryByTestId("sign")).not.toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

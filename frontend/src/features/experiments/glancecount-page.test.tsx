/**
 * The page "At a glance" against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the
 * drawings and every equation explained; a card flashed for a fifth of a second, covered, answered right and wrong, Stop
 * and the wiping; a card the screen left standing; a whole run of someone who guesses the large numbers; the model's
 * sliders; the check cases' "Set it up"; the preview.
 *
 * The timeouts are faked and the frames run by hand: a run of 15 cards lasts most of a minute.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { GlancecountPage, GlancecountPreview } from "./glancecount-page";
import { session } from "./simulate/glancecount";

const T = E.glancecount;
const S = T.run.status;
/** As the page shows it, its hard spaces as plain ones. */
const plain = (text: string) => text.replace(/\u00a0/g, " ");
const fill = (line: string, values: Record<string, string>) =>
  plain(Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line));
/** The test's own line: the first of the page's. */
const status = () => plain(document.querySelector("p[role=status]")?.textContent ?? "");
const says = () => plain(screen.getByTestId("model-says").textContent ?? "");
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const card = () => screen.findByRole("img", { name: T.view_card });
const inCard = (id: string) => within(screen.getByRole("img", { name: T.view_card })).queryAllByTestId(id);

/** The page's first run: its numbers. */
const NUMBERS = session(1949, 15);
const say = (said: number) =>
  act(() =>
    fireEvent.click(within(screen.getByRole("group", { name: T.run.pad })).getByRole("button", { name: String(said) })),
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
  /** The cross, the dots in frames of 50 ms, the pattern. */
  const watch = () => {
    wait(900);
    for (let k = 0; k < 5; k++) frame(50);
    wait(250);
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

describe("at a glance", () => {
  it("draws the card, the answers, the shares and the costs, every equation explained", async () => {
    renderWithProviders(<GlancecountPage />);
    await card();
    for (const name of [T.view_answers, T.view_shares, T.view_cost]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // Four in the background, one in the trick, six check cases.
    expect(legends()).toHaveLength(11);
    expect(status()).toBe(plain(S.idle));
    expect(says()).toBe(fill(T.play.status.estimate, { bits: "4.20", need: "6.32", exact: "40" }));
    expect(screen.getAllByTestId("people")).toHaveLength(15);
    // One, two and three are paid for; the other twelve cost more than a glance yields.
    expect(screen.getAllByTestId("missing")).toHaveLength(12);
  });

  it("flashes a card, covers it, takes an answer and tells the number", async () => {
    renderWithProviders(<GlancecountPage />);
    await card();
    const { frame, wait, watch } = clock();
    press(T.run.start);
    expect(status()).toBe(plain(S.lead));
    expect(inCard("dot")).toHaveLength(0);
    wait(900);
    expect(status()).toBe(plain(S.look));
    expect(inCard("dot")).toHaveLength(NUMBERS[0]);
    for (let k = 0; k < 4; k++) frame(50);
    expect(inCard("dot")).toHaveLength(NUMBERS[0]);
    // Nothing is taken while the dots stand.
    say(1);
    expect(inCard("answer")).toHaveLength(0);
    frame(50);
    expect(inCard("dot")).toHaveLength(0);
    expect(inCard("mask")).toHaveLength(1);
    wait(250);
    expect(status()).toBe(plain(S.answer));
    say(NUMBERS[0]);
    expect(status()).toBe(fill(S.right, { shown: String(NUMBERS[0]), said: String(NUMBERS[0]) }));
    expect(inCard("dot")).toHaveLength(NUMBERS[0]);
    wait(1500);
    watch();
    say(NUMBERS[1] + 1);
    expect(status()).toBe(fill(S.wrong, { shown: String(NUMBERS[1]), said: String(NUMBERS[1] + 1) }));
    expect(inCard("answer")).toHaveLength(2);
    press(T.run.stop);
    expect(status()).toBe(plain(S.few));
    press(T.run.wipe);
    expect(status()).toBe(plain(S.idle));
    expect(inCard("answer")).toHaveLength(0);
  });

  it("does not count a card the screen left standing", async () => {
    renderWithProviders(<GlancecountPage />);
    await card();
    const { frame, wait } = clock();
    press(T.run.start);
    wait(900);
    frame(16);
    frame(400);
    expect(status()).toBe(plain(S.dropped));
    wait(900);
    expect(inCard("dot")).toHaveLength(NUMBERS[0]);
  });

  it("sums up a run of someone who takes every number above four for one more", { timeout: 180_000 }, async () => {
    renderWithProviders(<GlancecountPage />);
    await card();
    const { wait, watch } = clock();
    press(T.run.start);
    for (const shown of NUMBERS) {
      watch();
      say(shown > 4 ? shown + 1 : shown);
      wait(1500);
    }
    // The mean of 1/5 to 1/15 is 11 %.
    const found = { few_right: "4", few_all: "4", many_right: "0", many_all: "11", off: "11" };
    expect(status()).toBe(fill(S.found, found));
    expect(inCard("answer")).toHaveLength(15);
  });

  it("follows the model's sliders", async () => {
    renderWithProviders(<GlancecountPage />);
    await card();
    setSlider(T.play.shown, 3);
    await waitFor(() => expect(says()).toBe(fill(T.play.status.sure, { bits: "4.20", need: "3.88", exact: "100" })));
    setSlider(T.play.shown, 5);
    await waitFor(() => expect(says()).toBe(fill(T.play.status.mostly, { bits: "4.20", need: "5.35", exact: "74" })));
    setSlider(T.play.time, 40);
    await waitFor(() => expect(says()).toContain("1.94"));
  });

  it("sets up the check cases", async () => {
    renderWithProviders(<GlancecountPage />);
    await card();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    await waitFor(() => expect(sliderText(T.play.most_bits)).toMatch(/^2\.8\b/));
    expect(sliderText(T.play.shown)).toMatch(/^2\b/);
  });

  it("previews the model's answers, no controls", async () => {
    renderWithProviders(<GlancecountPreview paused />);
    expect(await screen.findByRole("img", { name: T.view_answers })).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

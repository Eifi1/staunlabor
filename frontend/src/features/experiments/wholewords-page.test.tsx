/**
 * The page "The word helps its letter" against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings and every equation explained; a flash, its mask, a right and a wrong answer,
 * Stop and the wiping; a flash the screen held too long; a whole run; the model's text, mask and way back; its clock; the
 * check cases' "Set it up"; the preview; and the words of the test in every language.
 *
 * The timeouts are faked and the frames run by hand: a run of 24 flashes lasts more than a minute.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS } from "@eifi1/ui-kit";
import cases from "@/features/experiments/simulate/cases/wholewords.json";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { session } from "./simulate/wholewords";
import { WholewordsPage, WholewordsPreview } from "./wholewords-page";
import { made } from "./wholewords-words";

const T = E.wholewords;
const S = T.run.status;
const plain = (text: string | null | undefined) => (text ?? "").replaceAll("\u00a0", " ");
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), plain(line));
/** The test's own line: the first of the page's. */
const status = () => plain(document.querySelector("p[role=status]")?.textContent);
const says = () => plain(screen.getByTestId("model-says").textContent);
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const card = () => screen.findByRole("img", { name: T.view_trial });

/** The page's first run, and what each of its flashes shows in English. */
const TRIALS = session(1886, 0);
const readyAt = (k: number) => made(TRIALS[k], "en");
const wrongAt = (k: number) => readyAt(k).offered.find((letter) => letter !== readyAt(k).right)!;
const name = (letter: string) =>
  act(() =>
    fireEvent.click(within(screen.getByRole("group", { name: T.run.offer })).getByRole("button", { name: letter })),
  );
const helps = (text: string, here: string, alone: string) =>
  fill(T.play.status.helps, { text, letter: "E", here, alone });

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
  /** The cross, the flash in frames of 10 ms, the mask: until the question stands. */
  const watch = () => {
    wait(700);
    for (let k = 0; k < 40 && screen.queryByTestId("mask") === null; k++) frame(10);
    wait(300);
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

describe("the word that helps its letter", () => {
  it("draws the card, the model and the push, every equation explained", async () => {
    renderWithProviders(<WholewordsPage />);
    await card();
    for (const view of [T.view_net, T.view_curve, T.view_push]) {
      expect(screen.getByRole("img", { name: view })).toBeInTheDocument();
    }
    // Five in the background, six check cases.
    expect(legends()).toHaveLength(11);
    expect(status()).toBe(plain(S.idle));
    expect(says()).toBe(helps("READ", "80", "68"));
    expect(screen.getAllByTestId("word")).toHaveLength(4);
    expect(screen.getAllByTestId("cell")).toHaveLength(4);
  });

  it("flashes four letters, masks them, asks for one and tells which it was", { timeout: 60_000 }, async () => {
    renderWithProviders(<WholewordsPage />);
    await card();
    const { frame, wait, watch } = clock();
    press(T.run.start);
    expect(status()).toBe(plain(S.look));
    expect(screen.getByTestId("cross")).toBeInTheDocument();
    wait(700);
    expect(screen.queryByTestId("cross")).not.toBeInTheDocument();
    // The two letters are not yet told.
    expect(screen.getByRole("button", { name: T.run.offer_first })).toHaveTextContent("·");
    frame(16);
    frame(50);
    expect(screen.queryByTestId("mask")).not.toBeInTheDocument();
    frame(50);
    expect(screen.getByTestId("mask")).toBeInTheDocument();
    wait(300);
    expect(status()).toBe(plain(S.ask));
    const first = readyAt(0);
    name(first.right);
    expect(status()).toBe(fill(S.right, { letter: first.right, text: first.shown }));
    wait(1100);
    watch();
    const second = readyAt(1);
    name(wrongAt(1));
    expect(status()).toBe(fill(S.wrong, { letter: second.right, text: second.shown }));
    press(T.run.stop);
    expect(status()).toBe(plain(S.few));
    // 100 ms, 17 less after the right answer, 51 more after the wrong one.
    expect(
      screen.getByText((_, element) => plain(element?.textContent) === fill(T.run.length, { ms: "134" })),
    ).toBeInTheDocument();
    press(T.run.wipe);
    expect(status()).toBe(plain(S.idle));
  });

  it("does not count a flash the screen held too long", async () => {
    renderWithProviders(<WholewordsPage />);
    await card();
    const { frame, wait } = clock();
    press(T.run.start);
    wait(700);
    frame(16);
    frame(200);
    wait(300);
    expect(status()).toBe(plain(S.late));
    wait(1100);
    press(T.run.stop);
    expect(status()).toBe(plain(S.idle));
  });

  it("tells after a whole run how word and lone letter compare", { timeout: 180_000 }, async () => {
    renderWithProviders(<WholewordsPage />);
    await card();
    const { wait, watch } = clock();
    press(T.run.start);
    TRIALS.forEach(({ kind }, k) => {
      watch();
      name(kind === "alone" ? wrongAt(k) : readyAt(k).right);
      wait(1100);
    });
    const found = fill(S.found, { word: "8", word_all: "8", alone: "0", alone_all: "8" });
    expect(status()).toBe(`${found} ${plain(S.clear)}`);
    expect(screen.getAllByTestId("span")).toHaveLength(3);
  });

  it(
    "asks for another run, not for a whole one, when a whole run held a late flash",
    { timeout: 180_000 },
    async () => {
      renderWithProviders(<WholewordsPage />);
      await card();
      const { frame, wait, watch } = clock();
      const lost = TRIALS.findIndex(({ kind }) => kind === "word");
      press(T.run.start);
      TRIALS.forEach((_, k) => {
        if (k === lost) {
          wait(700);
          frame(16);
          frame(200);
          wait(300);
          expect(status()).toBe(plain(S.late));
        } else {
          watch();
          name(readyAt(k).right);
        }
        wait(1100);
      });
      expect(screen.getByRole("button", { name: T.run.start })).toBeInTheDocument();
      expect(status()).toBe(plain(S.few));
    },
  );

  it("follows the model's text, mask and way back", async () => {
    renderWithProviders(<WholewordsPage />);
    await card();
    act(() => fireEvent.click(screen.getByRole("radio", { name: T.play.kinds.jumble })));
    await waitFor(() => expect(says()).toBe(helps("AEDR", "73", "68")));
    setSlider(T.play.mask_at, "40");
    await waitFor(() => expect(says()).toBe(helps("AEDR", "99", "95")));
    setSlider(T.play.mask_at, "3");
    await waitFor(() => expect(says()).toBe(fill(T.play.status.hardly, { text: "AEDR", letter: "E", alone: "51" })));
    setSlider(T.play.feedback, "0");
    await waitFor(() => expect(says()).toBe(fill(T.play.status.no_back, { text: "AEDR", letter: "E", here: "51" })));
    act(() => fireEvent.click(screen.getByRole("radio", { name: T.play.kinds.alone })));
    await waitFor(() => expect(says()).toBe(fill(T.play.status.alone, { letter: "E", alone: "51" })));
    expect(screen.queryByTestId("word")).not.toBeInTheDocument();
  });

  it("runs the model from nothing to the wiped screen and stops there", { timeout: 60_000 }, async () => {
    renderWithProviders(<WholewordsPage />);
    await card();
    const { frame } = clock();
    act(() => fireEvent.click(screen.getByRole("button", { name: DEFAULT_PLAY_CONTROLS_LABELS.restart })));
    expect(screen.queryByTestId("word")).not.toBeInTheDocument();
    for (let k = 0; k < 120; k++) frame(50);
    expect(screen.getByText(T.net.mask)).toBeInTheDocument();
    for (const cell of screen.getAllByTestId("cell")) expect(cell).toHaveAttribute("height", "0");
  });

  it("sets up the check cases", async () => {
    renderWithProviders(<WholewordsPage />);
    await card();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[2]));
    await waitFor(() => expect(says()).toBe(helps("YEAD", "80", "68")));
    act(() => fireEvent.click(buttons[3]));
    await waitFor(() => expect(says()).toBe(helps("READ", "100", "95")));
    act(() => fireEvent.click(buttons[5]));
    await waitFor(() => expect(says()).toBe(fill(T.play.status.no_back, { text: "READ", letter: "E", here: "68" })));
  });

  it("previews the model, no controls and no card that flashes", async () => {
    renderWithProviders(<WholewordsPreview paused />);
    expect(await screen.findByRole("img", { name: T.view_net })).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });

  it.each(["de-CH", "en", "es", "fr", "it", "hu", "zh"])("has 24 pairs of words apart in one letter: %s", (locale) => {
    const words = Array.from({ length: 24 }, (_, pair) => {
      const [one, other] = [true, false].map((first) => made({ pair, kind: "word", first }, locale));
      const jumble = made({ pair, kind: "jumble", first: true }, locale);
      const alone = made({ pair, kind: "alone", first: true }, locale);
      expect(one.place).toBe(Math.floor(pair / 6));
      expect([...one.shown].filter((letter, k) => letter !== other.shown[k])).toEqual([one.right]);
      expect([...one.offered].sort()).toEqual([one.right, other.right].sort());
      expect([...jumble.shown].sort()).toEqual([...one.shown].sort());
      expect(jumble.shown).not.toBe(one.shown);
      expect(jumble.shown[one.place]).toBe(one.right);
      expect(alone.shown).toBe("####".slice(0, one.place) + one.right + "####".slice(one.place + 1));
      return [one.shown, other.shown];
    }).flat();
    expect(new Set(words).size).toBe(48);
    expect(words.join("")).toMatch(/^[A-Z]{192}$/);
    // The engine's own list, over which its average is taken.
    if (locale === "en" || locale === "zh") expect(words).toEqual(cases.pairs);
  });
});

/**
 * The twelve coins' page against a mocked engine whose defaults are the real engine's (`src/test/experiments.ts`): the
 * drawings, every equation explained; the false coin found in three best weighings; uneven pans and a weighing that tells
 * nothing; thirteen coins with and without a good one; the balance that dodges; a new false coin drawn; the check cases'
 * "Set it up"; the preview.
 *
 * Read for a reader who asked for reduced motion, for whom the balance stands at once, so no frame has to be waited for.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, within } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { TwelvecoinsPage, TwelvecoinsPreview } from "./twelvecoins-page";

const X = E.twelvecoins;
const P = X.play;
/** Found as the library reads a text: its hard spaces as plain ones. */
const fill = (line: string, values: Record<string, string> = {}) =>
  Object.entries(values)
    .reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line)
    .replace(/\u00a0/g, " ");
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const scene = () => screen.findByRole("img", { name: X.view_scene });
/** The page's own line: the kit has status regions of its own. */
const status = () => screen.getAllByRole("status").find((element) => element.matches("p.text-primary"));
const coins = () => within(screen.getByRole("group", { name: P.coins_group })).getAllByRole("button");
/** Clicks a coin's button, whichever pan it lies on: once for the left one, twice for the right one. */
const lay = (place: number, times = 1) => {
  for (let i = 0; i < times; i += 1) act(() => fireEvent.click(coins()[place - 1]));
};

beforeEach(() => {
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
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("one false among twelve", () => {
  it("draws the balance, the chart and the stair, every equation explained, 24 cases at first", async () => {
    renderWithProviders(<TwelvecoinsPage />);
    await scene();
    expect(screen.getByRole("img", { name: X.view_first })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_tree })).toBeInTheDocument();
    // Three in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(10);
    expect(coins()).toHaveLength(12);
    expect(status()).toHaveTextContent(fill(P.status.empty, { cases: "24", coins: "12" }));
    expect(screen.getByRole("button", { name: P.weigh })).toBeDisabled();
  });

  it("finds the heavy seventh coin in three best weighings", async () => {
    renderWithProviders(<TwelvecoinsPage />);
    await scene();
    press(P.best);
    expect(status()).toHaveTextContent(fill(P.status.ready, { most: "8", cases: "24", total: "3" }));
    press(P.weigh);
    expect(status()).toHaveTextContent(fill(P.status.after, { cases: "8", more: "2" }));
    expect(screen.getByRole("list", { name: P.done })).toHaveTextContent(
      fill(P.done_line, { left: "1 2 3 4", right: "5 6 7 8", answer: X.answers.right, cases: "8" }),
    );
    press(P.best);
    press(P.weigh);
    press(P.best);
    expect(status()).toHaveTextContent(fill(P.status.ready_last));
    press(P.weigh);
    expect(status()).toHaveTextContent(fill(P.status.found_heavy, { coin: "7", weighings: "3" }));
    expect(screen.getByRole("button", { name: P.best })).toBeDisabled();
    press(P.again);
    expect(status()).toHaveTextContent(fill(P.status.empty, { cases: "24", coins: "12" }));
  });

  it("moves a coin from pan to pan, refuses uneven pans, and says when a weighing tells nothing", async () => {
    renderWithProviders(<TwelvecoinsPage />);
    await scene();
    lay(1);
    expect(coins()[0]).toHaveAccessibleName(fill(P.coin_left, { coin: "1" }));
    expect(status()).toHaveTextContent(fill(P.status.uneven, { left: "1", right: "0" }));
    expect(screen.getByRole("button", { name: P.weigh })).toBeDisabled();
    lay(2, 2);
    expect(coins()[1]).toHaveAccessibleName(fill(P.coin_right, { coin: "2" }));
    expect(status()).toHaveTextContent(fill(P.status.ready, { most: "20", cases: "24", total: "4" }));
    press(P.weigh);
    // Both good now: against one another they tell nothing. The pans are empty for the next weighing.
    lay(1);
    lay(2, 2);
    expect(status()).toHaveTextContent(fill(P.status.idle));
    lay(2);
    expect(coins()[1]).toHaveAccessibleName(fill(P.coin_off, { coin: "2" }));
  });

  it("needs four weighings for thirteen coins, and three with a good one beside them", async () => {
    renderWithProviders(<TwelvecoinsPage />);
    await scene();
    setSlider(P.coins, 13);
    press(P.best);
    expect(status()).toHaveTextContent(fill(P.status.ready, { most: "10", cases: "26", total: "4" }));
    act(() => fireEvent.click(screen.getByRole("switch", { name: P.spare })));
    expect(coins()).toHaveLength(14);
    press(P.best);
    expect(status()).toHaveTextContent(fill(P.status.ready, { most: "9", cases: "26", total: "3" }));
  });

  it("dodges with whatever leaves the most to do, and draws no coin then", async () => {
    renderWithProviders(<TwelvecoinsPage />);
    await scene();
    act(() => fireEvent.click(screen.getByRole("switch", { name: P.dodges })));
    expect(screen.getByRole("button", { name: P.draw })).toBeDisabled();
    for (let place = 1; place <= 12; place += 1) lay(place, place <= 6 ? 1 : 2);
    press(P.weigh);
    expect(status()).toHaveTextContent(fill(P.status.after, { cases: "12", more: "3" }));
  });

  it("draws a new false coin: the first, too light", async () => {
    renderWithProviders(<TwelvecoinsPage />);
    await scene();
    // The first draw is the coin's place, 0 the first; the second its kind, a half and more too light. Set up only
    // now, or the page's own random exhibit would take them.
    vi.spyOn(Math, "random").mockReturnValueOnce(0).mockReturnValueOnce(0.7);
    press(P.draw);
    for (let i = 0; i < 3; i += 1) {
      press(P.best);
      press(P.weigh);
    }
    expect(status()).toHaveTextContent(fill(P.status.found_light, { coin: "1", weighings: "3" }));
  });

  it("sets check cases up: six against six, and the second weighing", async () => {
    renderWithProviders(<TwelvecoinsPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[4]));
    expect(status()).toHaveTextContent(fill(P.status.ready, { most: "12", cases: "24", total: "4" }));
    act(() => fireEvent.click(buttons[5]));
    expect(status()).toHaveTextContent(fill(P.status.ready, { most: "3", cases: "8", total: "2" }));
  });

  it("previews the balance, no controls", async () => {
    renderWithProviders(<TwelvecoinsPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

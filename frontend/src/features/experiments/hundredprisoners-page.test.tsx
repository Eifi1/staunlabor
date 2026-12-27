/**
 * The hundred drawers' page against a mocked engine whose defaults are the real engine's (`src/test/experiments.ts`): the
 * drawings, every equation explained; the status line for each way a round can end; a new order, a hundred rounds and two
 * slips swapped; a player's way run and paused; a check case's "Set it up"; the preview.
 *
 * Read for a reader who asked for reduced motion; a way stands whole until it is run, for everyone.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { HundredprisonersPage, HundredprisonersPreview } from "./hundredprisoners-page";
import { figures, won, type Setup } from "./simulate/hundredprisoners";

const X = E.hundredprisoners;
const P = X.play;
const S = P.status;
/** Found as the library reads a text: its hard spaces as plain ones. */
const fill = (line: string, values: Record<string, string> = {}) =>
  Object.entries(values)
    .reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line)
    .replace(/\u00a0/g, " ");
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const cabinet = () => screen.findByRole("img", { name: X.view_cabinet });
/** The page's own line: the kit has status regions of its own. */
const status = () => screen.getAllByRole("status").find((element) => element.matches("p.text-primary"));
const says = (line: string, values: Record<string, string> = {}) =>
  expect(status()).toHaveTextContent(fill(line, values));
/** The kit's choice between two is a radio group. */
const choosePlan = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));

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
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("a hundred drawers", () => {
  it("draws the cabinet, the loops and the chart, every equation explained, and starts blind and lost", async () => {
    renderWithProviders(<HundredprisonersPage />);
    await cabinet();
    expect(screen.getByRole("img", { name: X.view_loops })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_chart })).toBeInTheDocument();
    // Four in the model, one in how it is computed, one in the trick, six check cases.
    expect(legends()).toHaveLength(12);
    says(S.blind_lost, { found: "51", people: "100" });
    says(S.player_fails, { player: "29", steps: "50" });
    expect(screen.getByRole("button", { name: P.swap })).toBeDisabled();
  });

  it("wins the same order from slip to slip, and loses it with fewer drawers", async () => {
    renderWithProviders(<HundredprisonersPage />);
    await cabinet();
    choosePlan(P.plans.numbers);
    says(S.numbers_won, { people: "100", longest: "41", tries: "50" });
    says(S.player_finds, { player: "29", steps: "41" });
    setSlider(P.tries, 40);
    says(S.numbers_lost, { found: "59", people: "100", longest: "41", tries: "40" });
    says(S.player_fails, { player: "29", steps: "40" });
    setSlider(P.tries, 1);
    says(S.player_fails_first, { player: "29" });
    setSlider(P.tries, 100);
    says(S.all_open);
  });

  it("gives ten players five drawers each and keeps the player among them", async () => {
    renderWithProviders(<HundredprisonersPage />);
    await cabinet();
    setSlider(P.people, 10);
    expect(screen.getByRole("slider", { name: P.player })).toHaveValue("10");
    expect(screen.getByRole("slider", { name: P.tries })).toHaveValue("5");
  });

  it("deals a new order and a hundred rounds, and counts the wins", async () => {
    vi.spyOn(Math, "random").mockReturnValue(0);
    renderWithProviders(<HundredprisonersPage />);
    await cabinet();
    choosePlan(P.plans.numbers);
    const from: Setup = { people: 100, tries: 50, plan: "numbers", seed: 0, swap: false };
    press(P.shuffle);
    says(figures({ ...from, seed: 1 }).found === 100 ? S.numbers_won : S.numbers_lost, {
      found: String(figures({ ...from, seed: 1 }).found),
      people: "100",
      longest: String(figures({ ...from, seed: 1 }).longest),
      tries: "50",
    });
    press(fill(P.series, { rounds: "100" }));
    const wins = won(from, 1) + won(from, 100);
    expect(screen.getByText(fill(P.tally, { won: String(wins), rounds: "101" }))).toBeInTheDocument();
  });

  it("sets up the worst order with two slips swapped, and swaps them itself", async () => {
    vi.spyOn(Math, "random").mockReturnValue(16 / 2 ** 32);
    renderWithProviders(<HundredprisonersPage />);
    await cabinet();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[4]));
    says(S.numbers_won, { people: "100", longest: "50", tries: "50" });
    // The same order drawn anew, not swapped: one loop of all hundred.
    press(P.shuffle);
    says(S.numbers_lost, { found: "0", people: "100", longest: "100", tries: "50" });
    press(P.swap);
    says(S.numbers_won, { people: "100", longest: "50", tries: "50" });
    expect(screen.getByRole("button", { name: P.swap })).toBeDisabled();
  });

  it("runs a player's way when asked, and holds it", async () => {
    renderWithProviders(<HundredprisonersPage />);
    await cabinet();
    press("Start");
    says(S.running, { player: "29" });
    press("Pause");
    expect(status()).not.toHaveTextContent(fill(S.running, { player: "29" }));
  });

  it("previews the cabinet, no controls", async () => {
    renderWithProviders(<HundredprisonersPreview paused />);
    expect(await cabinet()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

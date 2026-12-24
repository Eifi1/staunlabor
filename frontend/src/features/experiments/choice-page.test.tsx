/**
 * The page "More keys, more thinking time" against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings and every equation explained; a whole run answered by the
 * digits, a false start told and a wrong key counted; the opposite rule and a press on a key; Stop; the
 * model in the visitor's place; the model's sliders; the check cases' "Set it up"; the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { ChoicePage, ChoicePreview } from "./choice-page";
import { PRACTICE, session } from "./simulate/choice";

const C = E.choice;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The two cards' own lines: the run's first, then the model's. */
const statuses = () => [...document.querySelectorAll("p[role=status]")].map((line) => line.textContent ?? "");
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const run = () => screen.findByRole("img", { name: C.view_run });
const digit = (key: number) => act(() => fireEvent.keyDown(window, { code: `Digit${key}`, key: String(key) }));
const equal = (n: string, bits: string, ms: string) => fill(C.play.status.equal, { n, bits, ms });
/** The lamp of the trial that `progress` names, once it is lit and too late for a false start. */
const lights = async (progress: string) => {
  const view = await run();
  await waitFor(() => expect(within(view).getByText(progress)).toBeInTheDocument(), { timeout: 60_000 });
  await waitFor(() => expect(within(view).getByTestId("lit")).toBeInTheDocument(), { timeout: 60_000 });
  await act(() => new Promise<void>((done) => setTimeout(done, 200)));
};
const where = (k: number, lamps: number, repeats: number) =>
  k < PRACTICE
    ? fill(C.run.practice, { n: String(lamps), k: String(k + 1), all: String(PRACTICE) })
    : fill(C.run.progress, { n: String(lamps), k: String(k - PRACTICE + 1), all: String(repeats) });

beforeEach(() => {
  mockExperiments();
});

describe("more keys, more thinking time", () => {
  it("draws the lamps, the model and the trick, every equation explained", async () => {
    renderWithProviders(<ChoicePage />);
    const view = await run();
    expect(within(view).getByTestId("lit")).toBeInTheDocument();
    for (const name of [C.view_model, C.view_halving, C.view_measured]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    expect(screen.getAllByTestId("measured")).toHaveLength(5);
    // Three in the model, one in how it is computed, five check cases.
    expect(legends()).toHaveLength(9);
    expect(statuses()).toEqual([C.run.status.idle_direct, equal("8", "3", "393")]);
  });

  it("times a whole run, tells a false start and counts a wrong key", { timeout: 180_000 }, async () => {
    renderWithProviders(<ChoicePage />);
    await run();
    press(C.run.start);
    const trials = session(1952, 8);
    for (const [k, { lamps, lamp }] of trials.entries()) {
      const progress = where(k % (PRACTICE + 8), lamps, 8);
      if (k === 0) {
        const view = await run();
        await waitFor(() => expect(within(view).getByText(progress)).toBeInTheDocument(), { timeout: 60_000 });
        digit(1);
        await waitFor(() => expect(within(view).getByText(C.run.last_early)).toBeInTheDocument());
      }
      await lights(progress);
      // The first counted trial among eight lamps wrong, the rest right.
      const wrong = lamps === 8 && k % 10 === PRACTICE;
      digit((wrong ? (lamp + 1) % 8 : lamp) + 1);
    }
    await waitFor(() => expect(statuses()[0].startsWith(C.run.status.you)).toBe(true), { timeout: 60_000 });
    expect(screen.getAllByText(fill(C.run.wrong, { wrong: "0", all: "8" }))).toHaveLength(3);
    expect(screen.getByText(fill(C.run.wrong, { wrong: "1", all: "8" }))).toBeInTheDocument();
    expect(screen.getAllByTestId("middle")).toHaveLength(4);
  });

  it("takes the opposite key where that is the rule, and stops at once", { timeout: 180_000 }, async () => {
    renderWithProviders(<ChoicePage />);
    await run();
    pick(C.run.rule_opposite);
    await waitFor(() => expect(statuses()[0]).toBe(C.run.status.idle_opposite));
    press(C.run.start);
    // The first run's first block has two lamps.
    const [{ lamps, lamp }] = session(1952, 8);
    expect(lamps).toBe(2);
    await lights(where(0, lamps, 8));
    expect(statuses()[0]).toBe(C.run.status.running_opposite);
    act(() => {
      fireEvent.pointerDown(screen.getByRole("button", { name: String(lamps - lamp) }), { button: 0 });
    });
    await waitFor(() =>
      expect(within(screen.getByRole("img", { name: C.view_run })).getByText(C.run.last_right)).toBeInTheDocument(),
    );
    press(C.run.stop);
    await waitFor(() => expect(statuses()[0]).toBe(C.run.status.idle_opposite));
    expect(screen.queryByRole("group", { name: C.run.keys })).not.toBeInTheDocument();
  });

  it("lets the model answer: once unsure, the next time sure", async () => {
    renderWithProviders(<ChoicePage />);
    await run();
    press(C.run.model);
    const says = (key: "unsure" | "slower", ms: string, low: string, high: string) =>
      waitFor(() => expect(statuses()[0]).toBe(`${C.run.status.model} ${fill(C.run.status[key], { ms, low, high })}`));
    await says("unsure", "16", "\u22124", "34");
    press(C.run.model);
    await says("slower", "54", "39", "79");
  });

  it("follows the model's settings: one lamp, a favourite, a bit that costs nothing", async () => {
    renderWithProviders(<ChoicePage />);
    await run();
    setSlider(C.play.lean, "80");
    const uneven = { share: "82.5", bits: "1.16", all: "3", ms: "336", before: "393" };
    await waitFor(() => expect(statuses()[1]).toBe(fill(C.play.status.uneven, uneven)));
    setSlider(C.play.lean, "100");
    await waitFor(() => expect(statuses()[1]).toBe(fill(C.play.status.nothing, { ms: "300" })));
    setSlider(C.play.lean, "0");
    // The first "16" is the run's: how many trials count.
    act(() => fireEvent.click(screen.getAllByRole("radio", { name: "16" })[1]));
    await waitFor(() => expect(statuses()[1]).toBe(equal("16", "4", "424")));
    setSlider(C.play.bit, "0");
    await waitFor(() => expect(statuses()[1]).toBe(fill(C.play.status.free, { ms: "300" })));
  });

  it("sets up the measured lines and the uneven pair", async () => {
    renderWithProviders(<ChoicePage />);
    await run();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(5);
    act(() => fireEvent.click(buttons[2]));
    await waitFor(() => expect(statuses()[1]).toBe(equal("16", "4", "936")));
    act(() => fireEvent.click(buttons[3]));
    const uneven = { share: "70.0", bits: "0.88", all: "1", ms: "327", before: "331" };
    await waitFor(() => expect(statuses()[1]).toBe(fill(C.play.status.uneven, uneven)));
    act(() => fireEvent.click(buttons[4]));
    await waitFor(() => expect(statuses()[1]).toBe(equal("8", "3", "393")));
  });

  it("previews the model's visitor at the lamps, no controls", async () => {
    renderWithProviders(<ChoicePreview paused />);
    expect(await run()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

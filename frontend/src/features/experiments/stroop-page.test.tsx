/**
 * The page "It says red and it is blue" against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings and every equation explained; a whole run answered by the
 * digits, its practice cards not counted, wrong answers told; Stop; the model in the visitor's place;
 * the model's sliders; the check cases' "Set it up"; the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { PRACTICE, session } from "./simulate/stroop";
import { StroopPage, StroopPreview } from "./stroop-page";

const S = E.stroop;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The two cards' own lines: the run's first, then the model's. */
const statuses = () => [...document.querySelectorAll("p[role=status]")].map((line) => line.textContent ?? "");
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const run = () => screen.findByRole("img", { name: S.view_run });
const model = () => fill(S.play.status.delay, { ms: "183", wrong: "2.5" });
/** The card's word, once it is on the screen: between two cards it shows a sign alone. */
const shows = async (word: string, progress: string) => {
  const view = await run();
  await waitFor(() => expect(within(view).getByText(progress)).toBeInTheDocument(), { timeout: 60_000 });
  await waitFor(() => expect(within(view).getByText(word)).toBeInTheDocument(), { timeout: 60_000 });
  // The clock starts with a frame after the word is there; an answer before it does not count.
  await act(() => new Promise<void>((done) => requestAnimationFrame(() => requestAnimationFrame(() => done()))));
};

beforeEach(() => {
  mockExperiments();
});

describe("it says red and it is blue", () => {
  it("draws the card, the model and Stroop's result, every equation explained", async () => {
    renderWithProviders(<StroopPage />);
    const view = await run();
    expect(within(view).getByText(S.names.red)).toBeInTheDocument();
    for (const name of [S.view_walk, S.view_times, S.view_trick]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // Five in the model, one in how it is computed, five check cases.
    expect(legends()).toHaveLength(11);
    expect(statuses()).toEqual([S.run.status.idle, model()]);
  });

  it("times a whole run, leaves the practice cards out and counts a wrong answer", { timeout: 180_000 }, async () => {
    renderWithProviders(<StroopPage />);
    await run();
    press(S.run.start);
    const names = [S.names.red, S.names.blue, S.names.green, S.names.yellow];
    const cards = session(1935, 24);
    for (const [k, card] of cards.entries()) {
      const progress =
        k < PRACTICE
          ? fill(S.run.practice, { n: String(k + 1), all: "4" })
          : fill(S.run.progress, { n: String(k - PRACTICE + 1), all: "24" });
      await shows(names[card.word], progress);
      // The first practice card and the first counted one wrong, the rest right.
      const wrong = k === 0 || k === PRACTICE;
      act(() => {
        fireEvent.keyDown(window, { key: String(((card.ink + (wrong ? 1 : 0)) % 4) + 1) });
      });
    }
    await waitFor(() => expect(statuses()[0].startsWith(S.run.status.you)).toBe(true), { timeout: 60_000 });
    const first = cards[PRACTICE];
    const [fits, clash] = first.word === first.ink ? ["1", "0"] : ["0", "1"];
    expect(screen.getByText(fill(S.run.wrong, { wrong: fits, all: "12" }))).toBeInTheDocument();
    expect(screen.getByText(fill(S.run.wrong, { wrong: clash, all: "12" }))).toBeInTheDocument();
    expect(screen.getAllByTestId("middle")).toHaveLength(2);
  });

  it("stops at once, and shows shapes for an eye that tells the colours apart badly", async () => {
    renderWithProviders(<StroopPage />);
    await run();
    pick(S.run.look_shape);
    await waitFor(() =>
      expect(within(screen.getByRole("img", { name: S.view_run })).getByText(S.names.circle)).toBeInTheDocument(),
    );
    press(S.run.start);
    expect(await screen.findByRole("button", { name: `2 ${S.names.square}` })).toBeInTheDocument();
    expect(statuses()[0]).toBe(S.run.status.running);
    press(S.run.stop);
    await waitFor(() => expect(statuses()[0]).toBe(S.run.status.idle));
    expect(screen.queryByRole("button", { name: `2 ${S.names.square}` })).not.toBeInTheDocument();
  });

  it("lets the model answer: once unsure, the next time sure", async () => {
    renderWithProviders(<StroopPage />);
    await run();
    press(S.run.model);
    const says = (key: "unsure" | "slower", ms: string, low: string, high: string) =>
      waitFor(() => expect(statuses()[0]).toBe(`${S.run.status.model} ${fill(S.run.status[key], { ms, low, high })}`));
    await says("unsure", "180", "−105", "425");
    press(S.run.model);
    await says("slower", "335", "50", "420");
  });

  it("follows the sliders: no pull, no difference; a hasty reader errs", async () => {
    renderWithProviders(<StroopPage />);
    await run();
    setSlider(S.play.word, "0");
    await waitFor(() => expect(statuses()[1]).toBe(S.play.status.none));
    setSlider(S.play.word, "0.6");
    await waitFor(() => expect(statuses()[1]).toBe(fill(S.play.status.delay, { ms: "351", wrong: "7.8" })));
    setSlider(S.play.barrier, "5");
    await waitFor(() => expect(statuses()[1].startsWith(S.play.status.lost.split("{{")[0])).toBe(true));
  });

  it("sets up the careful reader and the one who sees only the colour", async () => {
    renderWithProviders(<StroopPage />);
    await run();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(5);
    act(() => fireEvent.click(buttons[4]));
    await waitFor(() => expect(statuses()[1]).toBe(fill(S.play.status.delay, { ms: "197", wrong: "0.1" })));
    act(() => fireEvent.click(buttons[1]));
    await waitFor(() => expect(statuses()[1]).toBe(S.play.status.none));
    act(() => fireEvent.click(buttons[0]));
    await waitFor(() => expect(statuses()[1]).toBe(model()));
  });

  it("previews the model at the test, no controls", async () => {
    renderWithProviders(<StroopPreview paused />);
    expect(await run()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

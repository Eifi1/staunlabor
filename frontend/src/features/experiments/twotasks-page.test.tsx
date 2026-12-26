/**
 * The page about two things at once against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the drawings
 * and every equation explained; a whole run answered by the arrow keys, each round's first card not counted, a wrong answer told; Stop;
 * the model's delay from both at once to one after the other; the check cases' "Set it up"; the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { answerTo, session } from "./simulate/twotasks";
import { TwotasksPage, TwotasksPreview } from "./twotasks-page";

const X = E.twotasks;
/** A line of the catalogue with its hard spaces plain, as `plain` makes the page's. */
const plain = (text: string) => text.replaceAll("\u00a0", " ");
const fill = (line: string, values: Record<string, string>) =>
  plain(Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line));
/** The two cards' own lines: the run's first, then the model's. The kit's tiles have empty regions of their own. */
const statuses = () => [...document.querySelectorAll("p[role=status]")].map((line) => plain(line.textContent ?? ""));
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const run = () => screen.findByRole("img", { name: X.view_run });
const waits = (wait: string, second: string, alone: string) => fill(X.play.status.waits, { wait, second, alone });
const START = waits("380", "1,080", "700");
/** The next digit, once it is on the screen; the clock starts with a frame after that, and an answer before it does not count. */
const shows = async (digit: number, progress: string) => {
  const view = await run();
  await waitFor(() => expect(within(view).getByText(progress)).toBeInTheDocument(), { timeout: 60_000 });
  await waitFor(() => expect(within(view).getByText(String(digit))).toBeInTheDocument(), { timeout: 60_000 });
  await act(
    () => new Promise<void>((done) => window.requestAnimationFrame(() => window.requestAnimationFrame(() => done()))),
  );
};

beforeEach(() => {
  mockExperiments();
});

describe("the second has to wait", () => {
  it("shows its drawings, explains every equation and starts with both cards at once", async () => {
    renderWithProviders(<TwotasksPage />);
    const view = await run();
    expect(within(view).getByText("7")).toBeInTheDocument();
    expect(within(view).getByText(X.questions.size)).toBeInTheDocument();
    expect(within(view).getByText(X.questions.parity)).toBeInTheDocument();
    for (const name of [X.view_stages, X.view_wait, X.view_measured]) {
      expect(screen.getByRole("img", { name: (found) => plain(found) === plain(name) })).toBeInTheDocument();
    }
    // Four in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    expect(statuses()).toEqual([X.run.status.idle, START]);
  });

  it(
    "times a whole run, leaves each round's first card out and counts a wrong answer",
    { timeout: 240_000 },
    async () => {
      renderWithProviders(<TwotasksPage />);
      await run();
      press(X.run.start);
      const cards = session(1927, 16);
      let inBlock = 0;
      for (const [k, card] of cards.entries()) {
        inBlock = k > 0 && cards[k - 1].block === card.block ? inBlock + 1 : 0;
        if (inBlock === 0) {
          const question = [X.questions.size, X.questions.parity][card.question];
          const next = card.block === 2 ? X.run.status.ready_mixed : fill(X.run.status.ready_alone, { question });
          await waitFor(() => expect(statuses()[0]).toBe(next), { timeout: 60_000 });
          press(X.run.go_on);
        }
        await shows(
          card.digit,
          inBlock === 0
            ? fill(X.run.warm_up, { n: String(card.block + 1), all: "5" })
            : fill(X.run.progress, { n: String(inBlock), all: card.block === 2 ? "16" : "4" }),
        );
        // The very first card, which does not count, and the first counted one wrong, the rest right.
        const rightKey = answerTo(card.digit, card.question);
        const key = k > 1 ? rightKey : 1 - rightKey;
        act(() => {
          fireEvent.keyDown(window, { key: key === 1 ? "ArrowRight" : "ArrowLeft" });
        });
      }
      await waitFor(() => expect(screen.getAllByTestId("middle")).toHaveLength(3), { timeout: 60_000 });
      expect(screen.getByText(fill(X.run.wrong, { wrong: "1", all: "16" }))).toBeInTheDocument();
      expect(screen.getAllByText(fill(X.run.wrong, { wrong: "0", all: "8" }))).toHaveLength(2);
      expect(screen.getByRole("button", { name: X.run.start })).toBeInTheDocument();
    },
  );

  it("stops at once and forgets the run", async () => {
    renderWithProviders(<TwotasksPage />);
    await run();
    press(X.run.start);
    press(X.run.go_on);
    expect(screen.getByRole("group", { name: X.run.answers })).toBeInTheDocument();
    expect(statuses()[0]).toBe(X.run.status.running);
    press(X.run.stop);
    expect(statuses()[0]).toBe(X.run.status.idle);
    expect(screen.queryByRole("group", { name: X.run.answers })).not.toBeInTheDocument();
  });

  it("lets the second wait less the later it comes, until nothing waits", async () => {
    renderWithProviders(<TwotasksPage />);
    await run();
    setSlider(X.play.delay_ms, "100");
    await waitFor(() => expect(statuses()[1]).toBe(waits("280", "980", "700")));
    expect(screen.getByTestId("wait")).toBeInTheDocument();
    setSlider(X.play.delay_ms, "380");
    await waitFor(() => expect(statuses()[1]).toBe(fill(X.play.status.free, { alone: "700" })));
    expect(screen.queryByTestId("wait")).not.toBeInTheDocument();
    setSlider(X.play.delay_ms, "700");
    await waitFor(() => expect(statuses()[1]).toBe(fill(X.play.status.in_turn, { alone: "700" })));
  });

  it("sets up the measured change and the delay from which nothing waits", async () => {
    renderWithProviders(<TwotasksPage />);
    await run();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    await waitFor(() => expect(statuses()[1]).toBe(waits("281", "981", "700")));
    act(() => fireEvent.click(buttons[4]));
    await waitFor(() => expect(statuses()[1]).toBe(fill(X.play.status.free, { alone: "700" })));
    act(() => fireEvent.click(buttons[3]));
    await waitFor(() => expect(statuses()[1]).toBe(START));
  });

  it("previews the two cards, no controls", async () => {
    renderWithProviders(<TwotasksPreview paused />);
    expect(await screen.findByRole("img", { name: X.view_stages })).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

/**
 * The page "A gram more or less" against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings and every equation explained; a whole run answered by the
 * digits, its practice pairs not counted; Stop; the model in the visitor's place; the two buttons and
 * the sliders; the check cases' "Set it up"; the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { formatNumber } from "@/shared/lib/format";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { PRACTICE, course, pair, stepAfter, type Answer } from "./simulate/weber";
import { WeberPage, WeberPreview } from "./weber-page";

const W = E.weber;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The two cards' own lines: the run's first, then the model's. */
const statuses = () => [...document.querySelectorAll("p[role=status]")].map((line) => line.textContent ?? "");
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const lines = () => screen.findByRole("img", { name: W.view_pair });
/** A weight as the page writes it in the tests' English, the thousands set apart. */
const grams = (value: number) => formatNumber(value, 0, "en");
const noticed = fill(W.play.status.noticed, { more: "5", weight: "100", right: "80", need: "3.9" });
const missed = fill(W.play.status.missed, { more: "5", weight: grams(1000), right: "54", need: "35.0" });
const fiveOn = (light: string, heavy: string) => fill(W.play.pair, { light, heavy });

beforeEach(() => {
  mockExperiments();
});

describe("a gram more or less", () => {
  it("draws the lines, the model and the trick, every equation explained", async () => {
    renderWithProviders(<WeberPage />);
    expect(within(await lines()).getAllByTestId("line")).toHaveLength(2);
    for (const name of [W.view_heaps, W.view_curve, W.view_share]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    expect(screen.getAllByTestId("measured")).toHaveLength(2);
    // Six in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(13);
    expect(statuses()).toEqual([W.run.status.idle, noticed]);
  });

  it(
    "takes a whole run, leaves the practice pairs out and finds no limit in an eye without one",
    {
      timeout: 180_000,
    },
    async () => {
      renderWithProviders(<WeberPage />);
      const view = await lines();
      press(W.run.start);
      const answers: Answer[] = [];
      for (const [k, long] of course(1834, 40).entries()) {
        const progress =
          k < PRACTICE
            ? fill(W.run.practice, { n: String(k + 1), all: "2" })
            : fill(W.run.progress, { n: String(k - PRACTICE + 1), all: "40" });
        await waitFor(() => expect(within(view).getByText(progress)).toBeInTheDocument(), { timeout: 60_000 });
        await waitFor(() => expect(within(view).queryAllByTestId("line")).toHaveLength(2), { timeout: 60_000 });
        const step = stepAfter(answers, long);
        const { upper_longer } = pair(1834, k, long, step);
        // The first practice pair wrong, which costs nothing; the rest right.
        const upper = k === 0 ? !upper_longer : upper_longer;
        act(() => {
          fireEvent.keyDown(window, { key: upper ? "1" : "2" });
        });
        if (k >= PRACTICE) answers.push({ long, step, right: true });
      }
      await waitFor(() => expect(statuses()[0]).toBe(`${W.run.status.you} ${W.run.status.few}`), { timeout: 60_000 });
      const hits = fill(W.run.hits, { right: "20", all: "20" });
      expect(screen.getAllByText((text) => text.startsWith(hits))).toHaveLength(2);
    },
  );

  it("stops at once", async () => {
    renderWithProviders(<WeberPage />);
    await lines();
    press(W.run.start);
    expect(await screen.findByRole("button", { name: `1 ${W.run.upper}` })).toBeInTheDocument();
    expect(statuses()[0]).toBe(W.run.status.running);
    press(W.run.stop);
    await waitFor(() => expect(statuses()[0]).toBe(W.run.status.idle));
    expect(screen.queryByRole("button", { name: `1 ${W.run.upper}` })).not.toBeInTheDocument();
  });

  it("lets the model answer: forty pairs leave it open, eighty decide for the share", async () => {
    renderWithProviders(<WeberPage />);
    await lines();
    press(W.run.model);
    await waitFor(() => expect(statuses()[0]).toBe(`${W.run.status.model} ${W.run.status.open}`));
    pick("80");
    await waitFor(() => expect(statuses()[0]).toBe(W.run.status.idle));
    press(W.run.model);
    const share = fill(W.run.status.share, { times: "20" });
    await waitFor(() => expect(statuses()[0]).toBe(`${W.run.status.model} ${share}`));
  });

  it("notices five grams on a hundred and not on a thousand", async () => {
    renderWithProviders(<WeberPage />);
    await lines();
    press(fiveOn(grams(1000), grams(1005)));
    await waitFor(() => expect(statuses()[1]).toBe(missed));
    press(fiveOn("100", "105"));
    await waitFor(() => expect(statuses()[1]).toBe(noticed));
    setSlider(W.play.more, "20");
    await waitFor(() =>
      expect(statuses()[1]).toBe(fill(W.play.status.sure, { more: "20", weight: "100", need: "3.9" })),
    );
  });

  it("sets up twice the weight, and the page's start again", async () => {
    renderWithProviders(<WeberPage />);
    await lines();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    await waitFor(() =>
      expect(statuses()[1]).toBe(fill(W.play.status.noticed, { more: "10", weight: "200", right: "75", need: "10.0" })),
    );
    act(() => fireEvent.click(buttons[5]));
    await waitFor(() => expect(statuses()[1]).toBe(noticed));
  });

  it("previews the model at the lines, no controls", async () => {
    renderWithProviders(<WeberPreview paused />);
    expect(await lines()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

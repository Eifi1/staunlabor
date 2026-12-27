/**
 * The page of "King minus man plus woman" against the engine's defaults (`src/test/experiments.ts`): the map and its answer, every
 * equation explained; lines of chess that turn the answer; the rules; a word chosen twice, which changes places; the check cases'
 * "Set it up"; the counts and the whole text; the score; the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { formatNumber } from "@/shared/lib/format";
import { WORDS, reckon, score, type Setup, type Word } from "./simulate/wordvectors";
import { useTried } from "./tried";
import { WordvectorsPage, WordvectorsPreview } from "./wordvectors-page";

const X = E.wordvectors;
const P = X.play;
const START: Setup = { a: "king", b: "man", c: "woman", chess: 0, rule: "usual" };
const plain = (text: string | null) => (text ?? "").replaceAll("\u00a0", " ");
const fill = (text: string, values: Record<string, string>) =>
  Object.entries(values).reduce((line, [key, value]) => line.replace(`{{${key}}}`, value), text);
const asked = ({ a, b, c, rule }: Setup) =>
  rule === "alone" ? X.words[a] : `${X.words[a]} − ${X.words[b]} + ${X.words[c]}`;
const scene = (change: Partial<Setup> = {}) => {
  const setup = { ...START, ...change };
  const answer = X.words[reckon(setup).answer];
  return screen.findByRole("img", { name: fill(X.view, { question: asked(setup), answer }) });
};
/** The status line for a setting, by the engine's port. */
const lineFor = (change: Partial<Setup>, answer: Word) => {
  const setup = { ...START, ...change };
  const value = formatNumber(reckon(setup).likeness[WORDS.indexOf(answer)], 2, "en");
  const line = setup.rule === "alone" ? X.status.alone : X.status.answer;
  return fill(line, { question: asked(setup), answer: X.words[answer], value });
};
const says = (line: string) =>
  waitFor(() =>
    expect(
      screen
        .getAllByRole("status")
        .map((element) => plain(element.textContent))
        .join("\n"),
    ).toContain(plain(line)),
  );
const choose = (label: string, value: string) =>
  act(() => fireEvent.change(screen.getByRole("combobox", { name: label }), { target: { value } }));
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

describe("king minus man plus woman", () => {
  it("lands at the queen, every equation explained", async () => {
    renderWithProviders(<WordvectorsPage />);
    expect(await scene()).toBeInTheDocument();
    await says(lineFor({}, "queen"));
    // Two in the background, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(9);
  });

  it("answers princess with three lines of chess and pawn with four", async () => {
    renderWithProviders(<WordvectorsPage />);
    await scene();
    setSlider(P.chess, 3);
    expect(await scene({ chess: 3 })).toBeInTheDocument();
    await says(lineFor({ chess: 3 }, "princess"));
    await says(fill(X.status.barred, { first: X.words.king }));
    setSlider(P.chess, 4);
    await says(lineFor({ chess: 4 }, "pawn"));
  });

  it("lets the question's own words answer, or does without the reckoning", async () => {
    renderWithProviders(<WordvectorsPage />);
    await scene();
    setSlider(P.chess, 3);
    choose(P.rule, "open");
    await says(lineFor({ chess: 3, rule: "open" }, "king"));
    await says(fill(X.status.own, { first: X.words.king }));
    choose(P.rule, "alone");
    expect(await scene({ chess: 3, rule: "alone" })).toBeInTheDocument();
  });

  it("changes two words' places when one is chosen twice, and goes through the examples and back", async () => {
    renderWithProviders(<WordvectorsPage />);
    await scene();
    choose(P.a, "woman");
    expect(await scene({ a: "woman", c: "king" })).toBeInTheDocument();
    press(P.other);
    expect(await scene()).toBeInTheDocument();
    press(P.other);
    expect(await scene({ a: "prince", b: "boy", c: "girl" })).toBeInTheDocument();
    press(P.again);
    expect(await scene()).toBeInTheDocument();
  });

  it("sets up the check cases", async () => {
    renderWithProviders(<WordvectorsPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[2]));
    expect(await scene({ chess: 4, rule: "alone" })).toBeInTheDocument();
    act(() => fireEvent.click(buttons[4]));
    expect(await scene({ chess: 3 })).toBeInTheDocument();
  });

  it("shows the counts it reckons with, and how many questions each rule answers", async () => {
    renderWithProviders(<WordvectorsPage />);
    await scene();
    const table = screen.getByRole("table", { name: X.text.table });
    const mother = within(table).getByRole("row", { name: new RegExp(`^${X.near.mother}`) });
    expect(
      within(mother)
        .getAllByRole("cell")
        .map((cell) => cell.textContent),
    ).toEqual(["0", "0", "3", "3", "2"]);
    for (const right of score(0)) {
      expect(screen.getByText(fill(X.score.of, { right: String(right), all: "72" }))).toBeInTheDocument();
    }
  });

  it("previews the page's question, no controls", async () => {
    renderWithProviders(<WordvectorsPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("combobox")).not.toBeInTheDocument();
  });
});

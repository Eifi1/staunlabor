/**
 * How many in the jar against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the jar with every sweet drawn and the
 * count held back, the reader's guess against the count, people asked at a
 * press as the engine asks them (`engine-cases.json`), the answer let out on
 * asking, and a check case's "Set it up".
 */
import { beforeEach, describe, expect, it } from "vitest";
import { fireEvent, screen, within } from "@testing-library/react";
import { E, legends, mockExperiments, showAnswer } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { formatNumber } from "@/shared/lib/format";
import { GuessPage } from "./guess-page";
import cases from "./simulate/engine-cases.json";
import { useTried } from "./tried";

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

const G = E.guess;
const P = G.play;
const fill = (text: string, values: Record<string, string | number>) =>
  Object.entries(values).reduce((out, [key, value]) => out.replaceAll(`{{${key}}}`, String(value)), text);

const ready = () => screen.findByRole("img", { name: G.jar_view });

/** A figure tile's text, found by its label (the first on the page: the
 *  figures stand before the legends that share their words): the label and
 *  the number beside it, a label's own digits aside. */
function tile(label: string): string {
  let node: HTMLElement | null = screen.getAllByText(label)[0];
  while (node && !/\d/.test((node.textContent ?? "").replace(label, ""))) node = node.parentElement;
  return node?.textContent ?? "";
}

/** The sweets the jar's drawing holds: one circle, one `M`, each, in the paths of arcs. */
function sweetsIn(svg: Element): number {
  return [...svg.querySelectorAll("path")]
    .map((path) => path.getAttribute("d") ?? "")
    .filter((d) => d.includes("a"))
    .reduce((count, d) => count + (d.match(/M/g)?.length ?? 0), 0);
}

/** The engine's crowd at the exhibit's jar from the exhibit's seed: the middles of its first `n`. */
function middlesOf(n: number) {
  const run = cases.guess.runs.find((r) => r.count === 659 && r.seed === 1906)!;
  return run.middles[run.prefixes.indexOf(n)];
}

const typeGuess = (value: string) => {
  const box = screen.getByRole("textbox", { name: `${P.guess} (${P.unit})` });
  fireEvent.change(box, { target: { value } });
  fireEvent.blur(box);
};

describe("how many in the jar", () => {
  it("draws every sweet in the jar and holds the count back, every equation explained", async () => {
    renderWithProviders(<GuessPage />);
    const jar = await ready();
    expect(sweetsIn(jar)).toBe(659);
    expect(screen.getByText(P.ask)).toBeInTheDocument();
    expect(screen.queryByText(P.count)).not.toBeInTheDocument();
    expect(screen.getByText(G.crowd.chart_held)).toBeInTheDocument();
    // Five in the model, two in how it is computed, one in the trick, five check cases.
    expect(legends()).toHaveLength(13);
  });

  it("draws exactly as many sweets as each jar holds", async () => {
    renderWithProviders(<GuessPage />);
    await ready();
    const jars = screen.getByRole("radiogroup", { name: P.jar });
    for (const [name, count] of [
      [G.jars.small, 54],
      [G.jars.medium, 139],
      [G.jars.huge, 5897],
    ] as const) {
      fireEvent.click(within(jars).getByRole("radio", { name }));
      expect(sweetsIn(screen.getByRole("img", { name: G.jar_view }))).toBe(count);
    }
  });

  it("tells the reader how far off the guess is once it is made, and lets the count out", async () => {
    renderWithProviders(<GuessPage />);
    await ready();
    typeGuess("600");
    const off = formatNumber((100 * 59) / 659, 1, "en");
    expect(screen.getByText(fill(P.low, { guess: "600", count: "659", off }))).toBeInTheDocument();
    expect(tile(P.count)).toContain("659");
    expect(screen.getByText(fill(G.chart.hint, { run: 1 }))).toBeInTheDocument();
  });

  it("asks people at a press as the engine asks them, the crowd's median among the figures", async () => {
    renderWithProviders(<GuessPage />);
    await ready();
    fireEvent.click(screen.getByRole("button", { name: G.crowd.ask_one }));
    expect(tile(G.figures.median)).toContain(formatNumber(middlesOf(1).median, 1, "en"));
    fireEvent.click(screen.getByRole("button", { name: fill(G.crowd.ask_other, { people: "100" }) }));
    fireEvent.click(screen.getByRole("button", { name: fill(G.crowd.ask_other, { people: "1,000" }) }));
    expect(tile(G.figures.people)).toContain("1,101");
    expect(tile(G.figures.median)).toContain(formatNumber(middlesOf(1101).median, 1, "en"));
    expect(screen.queryByText(G.figures.median_off)).not.toBeInTheDocument();
  });

  it("lets the answer out when the reader asks for it, without a guess", async () => {
    renderWithProviders(<GuessPage />);
    await ready();
    showAnswer();
    expect(screen.getByText(fill(P.revealed, { count: "659" }))).toBeInTheDocument();
    expect(screen.queryByText(G.crowd.chart_held)).not.toBeInTheDocument();
  });

  it("sets the medium jar up for a check case, a thousand crowds of a hundred in the trick", async () => {
    renderWithProviders(<GuessPage />);
    await ready();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    // Galton's ox has nothing on the page to set.
    expect(buttons).toHaveLength(4);
    fireEvent.click(buttons[3]);
    const jars = screen.getByRole("radiogroup", { name: P.jar });
    expect(within(jars).getByRole("radio", { name: G.jars.medium })).toBeChecked();
    expect(screen.getByText(fill(G.sweet.figures, { jar: G.jars.medium }))).toBeInTheDocument();
    expect(tile(G.sweet.inside)).toContain("47.2");
  });
});

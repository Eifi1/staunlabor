/**
 * The page of "How many are there, if one saw five?" against the engine's defaults (`src/test/experiments.ts`): the drawings,
 * every equation explained and the town's number held back; the answer once asked for and held again in the next town; a
 * further taxi; a guess below a number already seen; the reader's own numbers, the ones the rule cannot read among them; the
 * check cases' "Set it up"; and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, showAnswer } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { formatNumber } from "@/shared/lib/format";
import { TaxinumbersPage, TaxinumbersPreview } from "./taxinumbers-page";
import { fleet, sightings } from "./simulate/taxinumbers";
import { useTried } from "./tried";

const X = E.taxinumbers;
const P = X.play;
const fill = (text: string, values: Record<string, string>) =>
  Object.entries(values).reduce((line, [key, value]) => line.replace(`{{${key}}}`, value), text);
const n = (value: number) => formatNumber(value, 0, "en");
const viewOf = (numbers: number[]) => fill(X.view, { numbers: numbers.map(n).join("; ") });
const scene = (numbers = sightings(1994, 5)) => screen.findByRole("img", { name: viewOf(numbers) });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const type = (text: string) => fireEvent.change(screen.getByLabelText(P.own), { target: { value: text } });
/** The page's own line among the status regions (the stat tiles have empty ones). */
const says = (line: string) =>
  waitFor(() => expect(screen.getAllByRole("status").map((element) => element.textContent)).toContain(line));

const START = fill(P.status.start, { seen: "5", largest: "514" });

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

describe("how many are there, if one saw five", () => {
  it("shows five taxis, holds the town's number back, every equation explained", async () => {
    renderWithProviders(<TaxinumbersPage />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.getAllByTestId("taxi")).toHaveLength(5);
    expect(screen.getByRole("img", { name: X.view_gaps })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: fill(X.view_towns, { towns: "1,000", taxis: "500" }) })).toBeInTheDocument();
    // Four in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    await says(START);
    expect(screen.getByText(fill(X.bars.fleet, { value: "?" }))).toBeInTheDocument();
  });

  it("answers when asked, and holds the next town's number back again", async () => {
    renderWithProviders(<TaxinumbersPage />);
    await scene();
    showAnswer();
    await says(fill(P.status.shown, { fleet: "556", yours: "344", rule: "60" }));
    expect(screen.getByText(fill(X.bars.rule, { value: "616" }))).toBeInTheDocument();
    expect(screen.getByText(fill(P.limit, { limit: "934" }))).toBeInTheDocument();
    press(P.town);
    await scene(sightings(1995, 5));
    expect(screen.getByText(fill(X.bars.fleet, { value: "?" }))).toBeInTheDocument();
    showAnswer();
    expect(screen.getByText(fill(X.bars.fleet, { value: n(fleet(1995)) }))).toBeInTheDocument();
  });

  it("meets a further taxi and keeps the ones before, ten at most", async () => {
    renderWithProviders(<TaxinumbersPage />);
    await scene();
    press(P.more);
    expect(await scene(sightings(1994, 6))).toBeInTheDocument();
    setSlider(P.seen, "10");
    expect(await scene(sightings(1994, 10))).toBeInTheDocument();
    expect(screen.getByRole("button", { name: P.more })).toBeDisabled();
  });

  it("says when the guess is below a number already seen", async () => {
    renderWithProviders(<TaxinumbersPage />);
    await scene();
    setSlider(P.guess, "513");
    await says(fill(P.status.low, { largest: "514" }));
    setSlider(P.guess, "514");
    await says(START);
  });

  it("reads the reader's own numbers, each once, and says which it cannot read", async () => {
    renderWithProviders(<TaxinumbersPage />);
    await scene();
    type("60, 19 42;40, 19");
    await says(fill(P.status.own, { seen: "4", largest: "60", estimate: "74" }));
    expect(screen.getByRole("slider", { name: P.guess })).toBeDisabled();
    type("60, 0");
    expect(screen.getByText(fill(P.own_wrong, { most: "10", highest: "9999" }))).toBeInTheDocument();
    await says(START);
    type("");
    expect(screen.queryByText(fill(P.own_wrong, { most: "10", highest: "9999" }))).not.toBeInTheDocument();
    await says(START);
  });

  it("sets up the check cases", async () => {
    renderWithProviders(<TaxinumbersPage />);
    await scene();
    setSlider(X.towns.met, "2");
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    await says(fill(P.status.own, { seen: "5", largest: "92", estimate: "109" }));
    act(() => fireEvent.click(buttons[4]));
    expect(screen.getByRole("slider", { name: X.towns.met })).toHaveValue("5");
  });

  it("previews a town with its answer, no controls", async () => {
    renderWithProviders(<TaxinumbersPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.getByText(fill(X.bars.fleet, { value: "556" }))).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

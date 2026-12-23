/**
 * A million in twenty questions, against a mocked engine whose defaults are the real
 * engine's (`src/test/experiments.ts`), the cuts and the counting the port's (held to
 * the engine by `simulate.test.ts`): the drawings and every equation explained; the
 * reader's number found by yes and no, an answer taken back; the reader asking the
 * page, by a slider and by the middle; the page that dodges; other shares and other
 * lengths; the check cases' "Set it up"; the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { HalvingPage, HalvingPreview } from "./halving-page";

const X = E.halving;
const P = X.play;
const S = P.status;
const fill = (line: string, values: Record<string, string | number>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, String(value)), line);
const status = () =>
  screen
    .getAllByRole("status")
    .map((s) => s.textContent ?? "")
    .filter(Boolean)[0];
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const choose = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const line = () => screen.findByRole("img", { name: X.view_line });
/** A figure's tile, by its label: everything it says. */
const tile = (label: string) => screen.getByText(label).closest(".\\@container")?.textContent ?? "";
/** The number the standing question names. */
const asked = () => Number(/greater than ([\d,]+)\?/.exec(status())?.[1].replaceAll(",", ""));
/** Answers as somebody who thinks of `number`, until it is found; how many answers it took. */
const answer = (number: number) => {
  let answers = 0;
  while (/\?$/.test(status())) {
    press(number > asked() ? P.yes : P.no);
    answers += 1;
  }
  return answers;
};

beforeEach(() => mockExperiments());
afterEach(() => vi.restoreAllMocks());

describe("a million in twenty questions", () => {
  it("draws the line, the stairs and the trick, every equation explained", async () => {
    renderWithProviders(<HalvingPage />);
    await line();
    for (const name of [X.view_stairs, X.view_tree, X.view_cut])
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Five in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(13);
    expect(status()).toBe(fill(S.think, { numbers: "1,000,000", cut: "500,000" }));
    expect(screen.getByText(fill(P.facts, { share: 50, average: "19.95", most: 20 }))).toBeInTheDocument();
    expect(screen.getByText(fill(P.others, { one: "500,000.5", lie: 25 }))).toBeInTheDocument();
    for (const name of [P.undo, P.restart]) expect(screen.getByRole("button", { name })).toBeDisabled();
    // The valley's floor: the mean by halving, and at a quarter and a tenth.
    for (const mean of ["19.95", "24.81", "42.17"]) expect(screen.getAllByText(mean).length).toBeGreaterThan(0);
  });

  it("finds the reader's number by twenty answers at the most", async () => {
    renderWithProviders(<HalvingPage />);
    await line();
    expect(answer(617_284)).toBeLessThanOrEqual(20);
    expect(status()).toMatch(fill(S.found_reader, { x: "617,284", i: "" }).slice(0, 25));
    for (const name of [P.yes, P.no]) expect(screen.getByRole("button", { name })).toBeDisabled();
    expect(tile(P.missing)).toContain("0");
    press(P.restart);
    expect(status()).toBe(fill(S.think, { numbers: "1,000,000", cut: "500,000" }));
  });

  it("takes an answer back", async () => {
    renderWithProviders(<HalvingPage />);
    await line();
    press(P.yes);
    expect(status()).toBe(fill(S.question, { i: 2, cut: "750,000" }));
    expect(tile(P.left)).toContain("500,000");
    press(P.undo);
    press(P.no);
    expect(status()).toBe(fill(S.question, { i: 2, cut: "250,000" }));
  });

  it("cuts where the slider says, and begins anew", async () => {
    renderWithProviders(<HalvingPage />);
    await line();
    press(P.yes);
    setSlider(P.share, 25);
    await waitFor(() => expect(status()).toBe(fill(S.think, { numbers: "1,000,000", cut: "250,000" })));
    expect(screen.getByText(fill(P.facts, { share: 25, average: "24.81", most: 48 }))).toBeInTheDocument();
    expect(tile(P.asked)).toContain(fill(P.asked_note, { most: 48 }));
  });

  it("spells one of sixteen numbers in four answers", async () => {
    renderWithProviders(<HalvingPage />);
    await line();
    choose("16");
    expect(answer(11)).toBe(4);
    expect(status()).toBe(fill(S.found_reader, { x: 11, i: 4 }));
  });

  it("lets the reader ask for the page's number, by the slider and by the middle", async () => {
    vi.spyOn(Math, "random").mockReturnValue(0.7);
    renderWithProviders(<HalvingPage />);
    await line();
    choose("1,000");
    choose(P.whos.page);
    expect(status()).toBe(fill(S.start_page, { numbers: "1,000" }));
    expect(sliderText(P.cut)).toMatch(/^250\b/);
    press(P.ask);
    expect(status()).toBe(fill(S.yes, { cut: 250 }));
    setSlider(P.cut, 900);
    press(P.ask);
    expect(status()).toBe(fill(S.no, { cut: 900 }));
    press(P.half);
    let asked = 2;
    while (!(screen.getByRole("button", { name: P.ask }) as HTMLButtonElement).disabled) {
      press(P.ask);
      asked += 1;
    }
    expect(status()).toBe(fill(S.found_page, { x: 701, i: asked, least: 10 }));
    expect(screen.getByRole("button", { name: P.half })).toBeDisabled();
  });

  it("dodges as long as it can: never fewer than the ten questions a thousand need", async () => {
    renderWithProviders(<HalvingPage />);
    await line();
    choose("1,000");
    choose(P.whos.dodge);
    expect(status()).toBe(fill(S.start_dodge, { numbers: "1,000" }));
    press(P.ask);
    // A quarter below the cut: the page keeps the larger part.
    expect(status()).toBe(fill(S.yes, { cut: 250 }));
    expect(tile(P.left)).toContain("750");
    press(P.restart);
    press(P.half);
    for (let k = 0; k < 9; k++) press(P.ask);
    expect(tile(P.left)).toContain("2");
    press(P.ask);
    expect(status()).toMatch(new RegExp("Questions asked: 10\\. "));
  });

  it("sets itself to the check cases", async () => {
    renderWithProviders(<HalvingPage />);
    await line();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    expect(status()).toBe(fill(S.think, { numbers: "1,000,000", cut: "250,000" }));
    act(() => fireEvent.click(buttons[4]));
    expect(screen.getByRole("radio", { name: P.whos.dodge })).toBeChecked();
    expect(status()).toMatch(/Questions asked: 30\. /);
    act(() => fireEvent.click(buttons[0]));
    expect(status()).toBe(fill(S.think, { numbers: "1,000,000", cut: "500,000" }));
  });
});

describe("the overview's picture", () => {
  it("searches by itself", async () => {
    renderWithProviders(<HalvingPreview paused={false} />);
    await line();
    expect(screen.getByText(/> 500,000\?/)).toBeInTheDocument();
    await waitFor(() => expect(screen.getByText(/> 750,000\?/)).toBeInTheDocument(), { timeout: 60_000 });
  }, 180_000);
});

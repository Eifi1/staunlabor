/**
 * The machine that learns from its mistakes against a mocked engine whose
 * defaults are the real engine's (`src/test/experiments.ts`), the lessons the
 * port's (held to the engine by `simulate.test.ts`): the views and every
 * equation explained; from mistake to mistake and to the end; the reader's own
 * dots; the corners, with one machine and with two layers; the flowers; the
 * check cases' "Set it up"; and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { PerceptronPage, PerceptronPreview } from "./perceptron-page";
import { useTried } from "./tried";

const S = E.perceptron;
const P = S.play;
const fill = (line: string, values: Record<string, string | number>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, String(value)), line);
const status = () =>
  screen
    .getAllByRole("status")
    .map((s) => s.textContent ?? "")
    .filter(Boolean)[0];
const button = (name: string) => screen.getByRole("button", { name });
const press = (name: string) => act(() => fireEvent.click(button(name)));
const choose = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const plane = () => screen.findByRole("group", { name: S.view_plane });
const tile = (label: string) => screen.getByText(label).closest(".\\@container")?.textContent ?? "";
const dots = () => screen.queryAllByRole("button", { name: /^Dot \d+: / });
const dot = (k: number, kind: string) => button(fill(S.dot, { k, kind }));
const nextMistakes = (count: number) => {
  for (let k = 0; k < count; k++) press(P.next);
};

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

async function open(board?: string) {
  renderWithProviders(<PerceptronPage />);
  await plane();
  if (board) choose(board);
}

describe("the machine that learns from its mistakes", () => {
  it("draws the field and its charts, every equation explained, nothing learnt yet", async () => {
    await open();
    for (const name of [S.view_sum, S.view_rounds, S.view_length, S.view_curve])
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Five in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    expect(status()).toBe(P.status.start);
    expect(tile(S.figures.limit)).toContain("107");
  });

  it("goes from mistake to mistake until every dot is right", async () => {
    await open();
    press(P.next);
    expect(status()).toBe(P.status.missed_square);
    nextMistakes(20);
    expect(tile(S.figures.mistakes)).toContain("21");
    expect(tile(S.figures.wrong)).toContain("0");
    expect(tile(S.figures.fresh)).toContain("98.4");
    // No mistake is left: the next press shows the rest of the round, and the machine is done.
    press(P.next);
    expect(status()).toBe(fill(P.status.done, { n: 20, m: 21 }));
    expect(button(P.next)).toBeDisabled();
    press(P.forget);
    expect(status()).toBe(P.status.start);
  });

  it("is shown the dots by itself, stops when it is done, and begins again", async () => {
    await open();
    choose(P.speeds["1000"]);
    press(P.show);
    await waitFor(() => expect(status()).toBe(fill(P.status.done, { n: 20, m: 21 })));
    choose(P.speeds["3"]);
    press(P.show);
    expect(status()).toBe(P.status.start);
  });

  it("takes other dots, another rule and another order, and shows the rule on request", async () => {
    await open();
    press(P.next);
    setSlider(P.dots, 30);
    expect(status()).toBe(P.status.start);
    expect(tile(S.figures.wrong)).toContain(fill(S.figures.of, { n: 30 }));
    const limit = tile(S.figures.limit);
    setSlider(P.gap, 0.4);
    expect(tile(S.figures.limit)).not.toBe(limit);
    press(P.new_rule);
    const lines = (await plane()).querySelectorAll("polyline").length;
    act(() => fireEvent.click(screen.getByRole("switch", { name: P.reveal })));
    expect((await plane()).querySelectorAll("polyline")).toHaveLength(lines + 1);
    press(P.next);
    press(P.shuffle);
    expect(status()).toBe(P.status.start);
  });

  it("scales the weights with the step and keeps the lesson", async () => {
    await open();
    nextMistakes(3);
    const before = status();
    const sum = () => screen.getByRole("img", { name: S.view_sum }).textContent;
    const text = sum();
    setSlider(P.step, 0.5);
    expect(status()).toBe(before);
    expect(sum()).not.toBe(text);
  });

  it("learns the reader's own dots, and keeps what it knows when one joins", async () => {
    await open(P.boards.own);
    expect(dots()).toHaveLength(6);
    choose(S.kinds.circle);
    act(() => fireEvent.click(dot(1, S.kinds.square)));
    expect(dot(1, S.kinds.circle)).toBeInTheDocument();
    act(() => fireEvent.keyDown(dot(1, S.kinds.circle), { key: "Enter" }));
    expect(dots()).toHaveLength(5);
    press(P.next);
    press(P.throw);
    expect(dots()).toHaveLength(6);
    expect(status()).toBe(P.status.joined);
    expect(tile(S.figures.mistakes)).toContain("1");
    press(P.wipe);
    expect(status()).toBe(P.status.empty);
    expect(button(P.show)).toBeDisabled();
    expect(button(P.wipe)).toBeDisabled();
  });

  it("never learns the corners, unless one of them changes its kind or a second layer helps", async () => {
    await open(P.boards.corners);
    expect(tile(S.figures.limit)).toContain(S.figures.limit_none);
    nextMistakes(12);
    expect(status()).toMatch(/and it never ends/);
    choose(P.layer_two);
    expect(status()).toBe(P.status.two);
    expect(screen.getByRole("img", { name: S.view_layers })).toBeInTheDocument();
    expect(button(P.next)).toBeDisabled();
    choose(P.layer_one);
    act(() => fireEvent.click(dot(4, S.kinds.square)));
    choose(P.speeds["1000"]);
    press(P.show);
    await waitFor(() => expect(status()).toMatch(/^Done: all 4 dots/));
  });

  it("parts two irises and not the other two", async () => {
    await open(P.boards.iris);
    nextMistakes(11);
    expect(status()).toBe(fill(P.status.done, { n: 100, m: 10 }));
    choose(P.boards.mixed);
    expect(tile(S.figures.limit)).toContain(S.figures.limit_none);
    expect(screen.queryByText(S.figures.fresh)).toBeNull();
  });

  it("sets up the cases: the flowers, the pair of squares, one step, and two layers", async () => {
    await open();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    await waitFor(() => expect(status()).toBe(fill(P.status.done, { n: 100, m: 10 })));
    act(() => fireEvent.click(buttons[3]));
    await waitFor(() => expect(status()).toBe(fill(P.status.done, { n: 2, m: 2 })));
    act(() => fireEvent.click(buttons[4]));
    await waitFor(() => expect(status()).toBe(P.status.missed_square));
    act(() => fireEvent.click(buttons[5]));
    await waitFor(() => expect(status()).toBe(P.status.two));
  });

  it("previews the field, without the controls", async () => {
    renderWithProviders(<PerceptronPreview paused />);
    await plane();
    expect(screen.queryByRole("slider")).toBeNull();
    expect(screen.queryByRole("button")).toBeNull();
  });
});

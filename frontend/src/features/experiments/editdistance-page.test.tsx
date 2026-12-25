/**
 * The page "How far is house from mouse" against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings and every equation explained; kitten and sitting three
 * changes apart; the table emptied, filled a box at a time and to a box pressed; words of one's own, a
 * ready pair, the same word twice and none; a slip equally near to two words until a keyboard is chosen;
 * the check cases' "Set it up"; the table running to its end on faked frames; the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { EditdistancePage, EditdistancePreview } from "./editdistance-page";

const X = E.editdistance;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The two cards' own lines: the table's first, then the guess's. */
const statuses = () => [...document.querySelectorAll("p[role=status]")].map((line) => line.textContent ?? "");
const view = () => screen.findByRole("img", { name: X.view_table });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const type = (name: string, value: string) =>
  act(() => fireEvent.change(screen.getByRole("textbox", { name }), { target: { value } }));
const whole = (d: string, change: string, drop: string, add: string) =>
  fill(X.play.status.whole, { d, change, drop, add });

/** Steps the browser's frames by hand: `run(n)` plays `n` frames, 20 ms each. */
function frames() {
  let next: FrameRequestCallback | null = null;
  let now = 1000;
  vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => {
    next = callback;
    return 1;
  });
  vi.stubGlobal("cancelAnimationFrame", () => {
    next = null;
  });
  return (count: number) => {
    for (let i = 0; i < count; i += 1) {
      act(() => {
        const callback = next;
        next = null;
        now += 20;
        callback?.(now);
      });
    }
  };
}

beforeEach(() => {
  mockExperiments();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("how far one word is from another", () => {
  it("draws the table, the list and the ways, every equation explained", async () => {
    renderWithProviders(<EditdistancePage />);
    await view();
    for (const name of [X.view_guess, X.view_ways]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // Two in the background, one in the trick, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(10);
    expect(statuses()).toEqual([
      whole("3", "2", "0", "1"),
      fill(X.guess.status.several, { words: "HOTEL, MOTEL", d: "1" }),
    ]);
    const lined = screen.getByTestId("lined-up");
    expect([...lined.querySelectorAll("[data-kind]")].map((step) => step.getAttribute("data-kind"))).toEqual([
      "change",
      "keep",
      "keep",
      "keep",
      "change",
      "keep",
      "add",
    ]);
  });

  it("empties the table, fills it box by box and says what each is chosen from", async () => {
    renderWithProviders(<EditdistancePage />);
    const picture = await view();
    press(X.play.empty_again);
    expect(statuses()[0]).toBe(X.play.status.start);
    expect(screen.queryByTestId("lined-up")).not.toBeInTheDocument();
    press(X.play.step);
    const box = (values: Record<string, string>) => fill(X.play.status.box, { all: "42", ...values });
    // K against S: a change from the corner.
    expect(statuses()[0]).toBe(box({ n: "1", slant: "0", cost: "1", up: "1", left: "1", least: "1" }));
    // The box of KITT and SIT, the one the background works out.
    setSlider(X.play.built, "24");
    expect(statuses()[0]).toBe(box({ n: "24", slant: "2", cost: "0", up: "1", left: "3", least: "2" }));
    // The edge's boxes cannot be pressed: the first that can is number 1.
    act(() => fireEvent.click(picture.querySelectorAll("g.cursor-pointer")[0]));
    expect(statuses()[0]).toBe(box({ n: "1", slant: "0", cost: "1", up: "1", left: "1", least: "1" }));
    setSlider(X.play.built, "42");
    expect(statuses()[0]).toBe(whole("3", "2", "0", "1"));
  });

  it("takes words of one's own, a ready pair, one word twice and none", async () => {
    renderWithProviders(<EditdistancePage />);
    await view();
    type(X.play.from, "teh");
    type(X.play.to, "the 4!");
    expect(statuses()[0]).toMatch(new RegExp(`^${X.play.status.whole.split("{{d}}")[0]}2`));
    type(X.play.to, "teh");
    expect(statuses()[0]).toBe(X.play.status.same);
    type(X.play.to, "");
    expect(statuses()[0]).toBe(whole("3", "0", "3", "0"));
    expect(screen.getByRole("button", { name: X.play.step })).toBeDisabled();
    type(X.play.from, "");
    expect(statuses()[0]).toBe(X.play.status.empty);
    const choice = screen.getByRole("combobox", { name: X.play.example });
    act(() => fireEvent.change(choice, { target: { value: "0" } }));
    expect(screen.getByRole("textbox", { name: X.play.from })).toHaveValue(X.play.pair_a);
    expect(statuses()[0]).toBe(whole("1", "1", "0", "0"));
  });

  it("parts HOTEL from MOTEL once the keyboard counts", async () => {
    renderWithProviders(<EditdistancePage />);
    await view();
    expect(screen.getAllByTestId("nearest")).toHaveLength(2);
    act(() => fireEvent.click(screen.getAllByRole("radio", { name: "QWERTZ" })[1]));
    await waitFor(() => expect(statuses()[1]).toBe(fill(X.guess.status.one, { words: "HOTEL", d: "0.5" })));
    expect(screen.getAllByTestId("nearest")).toHaveLength(1);
    type(X.guess.typed, "taxi");
    expect(statuses()[1]).toBe(fill(X.guess.status.known, { words: "TAXI" }));
    type(X.guess.typed, "");
    expect(statuses()[1]).toBe(X.guess.status.empty);
  });

  it("sets up the changed gene and the neighbouring key", async () => {
    renderWithProviders(<EditdistancePage />);
    await view();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    await waitFor(() => expect(statuses()[0]).toBe(whole("3", "0", "3", "0")));
    act(() => fireEvent.click(buttons[5]));
    await waitFor(() => expect(statuses()[0]).toBe(whole("0.5", "1", "0", "0")));
  });

  it("runs from an empty table to the full one and stops", async () => {
    const run = frames();
    renderWithProviders(<EditdistancePage />);
    await view();
    press("Start");
    run(100);
    expect(statuses()[0]).toMatch(/42/);
    expect(screen.queryByTestId("lined-up")).not.toBeInTheDocument();
    run(700);
    expect(statuses()[0]).toBe(whole("3", "2", "0", "1"));
  });

  it("previews the table, no controls", async () => {
    renderWithProviders(<EditdistancePreview paused />);
    expect(await view()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

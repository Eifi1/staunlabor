/**
 * Three letters, one building block against a mocked engine whose defaults are
 * the real engine's (`src/test/experiments.ts`): the strand, the table, the
 * heap and the trick's bars, every equation explained; a silent change, one
 * that swaps a block and one that ends the chain; letters lost and doubled; the
 * strand read word by word; more random codes; the check cases' "Set it up";
 * and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { CodonPage, CodonPreview } from "./codon-page";
import { useTried } from "./tried";

const X = E.codon;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const statuses = () => screen.getAllByRole("status").map((element) => element.textContent ?? "");
const strand = () => screen.findByRole("img", { name: X.view_strand });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const write = (letter: string) => act(() => fireEvent.click(screen.getByRole("radio", { name: letter })));
const said = (key: keyof typeof X.play.status, values: Record<string, string> = {}) => fill(X.play.status[key], values);

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("three letters, one building block", () => {
  it("draws the strand, the table, the heap and the bars, every equation explained", async () => {
    renderWithProviders(<CodonPage />);
    await strand();
    for (const view of [X.view_table, X.view_heap, X.view_lengths, X.view_places]) {
      expect(screen.getByRole("img", { name: view })).toBeInTheDocument();
    }
    // Four in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    expect(statuses()[0]).toBe(said("original", { n: "20" }));
    const word = { word: "CUG", block: X.blocks.L, same: "4", other: "5", stop: "0" };
    expect(screen.getByText(fill(X.table.word, word))).toBeInTheDocument();
  });

  it("keeps the chain for a silent letter, swaps one block for another, and breaks off at a stop", async () => {
    renderWithProviders(<CodonPage />);
    await strand();
    write("A");
    expect(statuses()[0]).toBe(said("same", { n: "20" }));
    press(X.play.original);
    setSlider(X.play.place, 20);
    write("U");
    expect(statuses()[0]).toBe(said("one", { i: "7", new: X.blocks.V, old: X.blocks.E }));
    press(X.play.original);
    setSlider(X.play.place, 19);
    write("U");
    expect(statuses()[0]).toBe(said("stop", { i: "7", word: "UAG", n: "6" }));
  });

  it("shifts the words for one lost letter and puts them right for three", async () => {
    renderWithProviders(<CodonPage />);
    await strand();
    setSlider(X.play.place, 20);
    press(X.play.lose);
    expect(statuses()[0]).toBe(said("shift_stop", { i: "19", word: "UGA", n: "18" }));
    press(X.play.lose);
    expect(statuses()[0]).toBe(said("shift", { n: "6" }));
    press(X.play.lose);
    expect(statuses()[0]).toBe(said("several", { front: "7", back: "12", fresh: "0", gone: "1" }));
    press(X.play.double);
    expect(statuses()[0]).toBe(said("shift", { n: "8" }));
  });

  it("reads the strand word by word", async () => {
    renderWithProviders(<CodonPage />);
    await strand();
    press(X.play.step);
    expect(statuses()[0]).toBe(said("reading", { i: "1", word: "AUG", block: X.blocks.M }));
    for (let i = 0; i < 18; i++) press(X.play.step);
    expect(statuses()[0]).toBe(said("reading", { i: "19", word: "GUG", block: X.blocks.V }));
    press(X.play.step);
    expect(statuses()[0]).toBe(said("original", { n: "20" }));
  });

  it("draws more random codes onto the heap", async () => {
    renderWithProviders(<CodonPage />);
    await strand();
    expect(statuses()).toContain(fill(X.heap.some, { better: "1", drawn: "10,000" }));
    const more = fill(X.heap.more, { n: "10,000" });
    press(more);
    expect(statuses()).toContain(fill(X.heap.some, { better: "1", drawn: "20,000" }));
    press(more);
    expect(statuses()).toContain(fill(X.heap.some, { better: "2", drawn: "30,000" }));
  });

  it("sets up the check cases", async () => {
    renderWithProviders(<CodonPage />);
    await strand();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    await waitFor(() => expect(statuses()[0]).toBe(said("one", { i: "7", new: X.blocks.V, old: X.blocks.E })));
    expect(sliderText(X.play.place)).toContain("20");
    act(() => fireEvent.click(buttons[0]));
    await waitFor(() => expect(statuses()[0]).toBe(said("original", { n: "20" })));
  });

  it("previews the strand, no controls", async () => {
    renderWithProviders(<CodonPreview paused />);
    expect(await strand()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

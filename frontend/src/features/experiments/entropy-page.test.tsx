/**
 * How much is in a message against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the tree, the bits, the coin's charts,
 * the trick and Shannon's, every equation explained; the sample's bits; a text
 * of one's own, one character alone and none; the tables; a character picked;
 * the tree taken apart and joined pair by pair; the coin's blocks; the check
 * cases' "Set it up"; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { EntropyPage, EntropyPreview } from "./entropy-page";
import { useTried } from "./tried";

const X = E.entropy;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const statuses = () => screen.getAllByRole("status").map((element) => element.textContent ?? "");
/** The coin card's own line: empty status lines of the page stand between the two. */
const coin = () => statuses().find((text) => text.includes(" a toss") || text.includes("each toss"));
const tree = () => screen.findByRole("img", { name: X.view_tree });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const type = (value: string) =>
  act(() => fireEvent.change(screen.getByRole("textbox", { name: X.play.text }), { target: { value } }));
const choose = (value: string) =>
  act(() => fireEvent.change(screen.getByRole("combobox", { name: X.play.source }), { target: { value } }));

const SAMPLE = fill(X.play.status.text, { n: "71", k: "16", utf8: "568", huffman: "237", least: "234.3" });

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("how much is in a message", () => {
  it("draws the tree, the bits, the coin and the charts, every equation explained, the sample's bits told", async () => {
    renderWithProviders(<EntropyPage />);
    await tree();
    for (const view of [X.view_bits, X.view_blocks, X.view_coin, X.view_trick]) {
      expect(screen.getByRole("img", { name: view })).toBeInTheDocument();
    }
    // Shannon's band stands in the background, folded at first.
    expect(screen.getByLabelText(X.view_context)).toBeInTheDocument();
    // Six in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(13);
    expect(statuses()[0]).toBe(SAMPLE);
    expect(screen.getByText(fill(X.play.table_note, { table: "159" }))).toBeInTheDocument();
    // The bits read back give the sentence again.
    expect(screen.getByText(X.play.sample)).toBeInTheDocument();
  });

  it("codes a text of one's own, one character alone and none", async () => {
    renderWithProviders(<EntropyPage />);
    await tree();
    type("aaab");
    expect(statuses()[0]).toBe(fill(X.play.status.text, { n: "4", k: "2", utf8: "32", huffman: "4", least: "3.2" }));
    expect(screen.getByText("0001")).toBeInTheDocument();
    type("aaaa");
    expect(statuses()[0]).toBe(fill(X.play.status.single, { a: "a" }));
    type("");
    expect(statuses()[0]).toBe(X.play.status.empty);
    expect(screen.queryByRole("img", { name: X.view_tree })).not.toBeInTheDocument();
  });

  it("codes the German letters and tells a picked one's share, information and word", async () => {
    renderWithProviders(<EntropyPage />);
    await tree();
    choose("german");
    expect(statuses()[0]).toBe(fill(X.play.status.table, { k: "26", even: "5", mean: "4.099", h: "4.063" }));
    expect(screen.queryByRole("textbox", { name: X.play.text })).not.toBeInTheDocument();
    expect(
      screen.getByText(fill(X.words.picked, { a: "e", share: "17.40", ideal: "2.52", bits: "3" })),
    ).toBeInTheDocument();
    press("q 01001001101");
    expect(
      screen.getByText(fill(X.words.picked, { a: "q", share: "0.02", ideal: "12.29", bits: "11" })),
    ).toBeInTheDocument();
  });

  it("takes the tree apart and joins it again, the two lightest first", async () => {
    renderWithProviders(<EntropyPage />);
    await tree();
    choose("shannon");
    press(X.play.apart);
    expect(statuses()[0]).toBe(fill(X.play.status.apart, { k: "4" }));
    press(X.play.step);
    expect(statuses()[0]).toBe(fill(X.play.status.joined, { i: "1", all: "3", a: "C", b: "D", share: "25.0" }));
    press(X.play.step);
    expect(statuses()[0]).toBe(fill(X.play.status.joined, { i: "2", all: "3", a: "B", b: "CD", share: "50.0" }));
    press(X.play.step);
    expect(statuses()[0]).toBe(fill(X.play.status.table, { k: "4", even: "2", mean: "1.750", h: "1.750" }));
  });

  it("gives the bent coin's tosses a word together", async () => {
    renderWithProviders(<EntropyPage />);
    await tree();
    const told = (n: string, words: string, mean: string) => fill(X.coin.status, { n, words, mean, h: "0.469" });
    expect(coin()).toBe(told("3", "8", "0.533"));
    setSlider(X.coin.block, "6");
    expect(coin()).toBe(told("6", "64", "0.470"));
    setSlider(X.coin.block, "1");
    expect(coin()).toBe(fill(X.coin.status_one, { h: "0.469" }));
    setSlider(X.coin.share, "50");
    expect(coin()).toBe(fill(X.coin.status_one, { h: "1.000" }));
  });

  it("sets up Huffman's own table, Wikipedia's sentence and MacKay's three tosses", async () => {
    renderWithProviders(<EntropyPage />);
    await tree();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    await waitFor(() =>
      expect(statuses()[0]).toBe(fill(X.play.status.table, { k: "13", even: "4", mean: "3.420", h: "3.355" })),
    );
    act(() => fireEvent.click(buttons[2]));
    await waitFor(() =>
      expect(statuses()[0]).toBe(
        fill(X.play.status.text, { n: "36", k: "16", utf8: "288", huffman: "135", least: "133.7" }),
      ),
    );
    setSlider(X.coin.block, "8");
    act(() => fireEvent.click(buttons[5]));
    await waitFor(() => expect(coin()).toContain("0.533"));
  });

  it("previews the tree, no controls", async () => {
    renderWithProviders(<EntropyPreview paused />);
    expect(await tree()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

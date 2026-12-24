/**
 * An error that gives itself away against a mocked engine whose answer is the
 * real engine's (`src/test/experiments.ts`): the circles, the word, the trick,
 * the line's text and the chart, every equation explained; Wikipedia's 1011
 * arriving clean; a bit flipped from the keyboard and mended, two flipped and
 * mended wrong, the eighth bit finding them; a message bit changed; the check
 * cases' "Set it up" (Hamming's example, the eighth bit); the sample text over
 * the line at 2 %, a new noise, a text of one's own and none; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { HammingPage, HammingPreview } from "./hamming-page";
import { useTried } from "./tried";

const H = E.hamming;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
/** The play's line under its controls, and the line card's. */
const statuses = () => screen.getAllByRole("status").map((element) => element.textContent ?? "");
const played = () => statuses()[0];
const line = () => statuses().find((text) => text.startsWith("Bare,") || text === H.line.status_empty);
const bit = (position: number) => screen.getByRole("button", { name: new RegExp(`^Bit at position ${position} `) });
const flip = (position: number) => act(() => fireEvent.keyDown(bit(position), { key: "Enter" }));
const venn = () => screen.findByRole("group", { name: H.view_venn });

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("an error that gives itself away", () => {
  it("draws the circles, the word, the trick, the line and the chart, every equation explained, the word clean", async () => {
    renderWithProviders(<HammingPage />);
    await venn();
    for (const view of [H.view_word, H.view_trick, H.view_line, H.view_chart]) {
      expect(screen.getByRole("img", { name: view })).toBeInTheDocument();
    }
    // Eight in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(15);
    expect(played()).toBe(H.play.status.clean);
    expect(bit(3)).toHaveAccessibleName(fill(H.bit, { position: "3", role: "d1", bit: "1" }));
    expect(screen.getByText(fill(H.word.message, { bits: "1011", mark: "✓" }))).toBeInTheDocument();
    expect(screen.getByText(H.trick.none)).toBeInTheDocument();
    expect(screen.getByText(fill(H.model.isbn_numbers, { sum: "93", digit: "7", swapped: "7" }))).toBeInTheDocument();
    expect(screen.getByText(fill(H.model.iban_numbers, { iban: "1", swapped: "49" }))).toBeInTheDocument();
  });

  it("mends one flipped bit and mends two wrong, from the keyboard", async () => {
    renderWithProviders(<HammingPage />);
    await venn();
    flip(5);
    expect(played()).toBe(fill(H.play.status.mended, { binary: "101", position: "5" }));
    expect(screen.getByText(fill(H.trick.named, { position: "5", binary: "101" }))).toBeInTheDocument();
    expect(screen.getByText(fill(H.word.names, { binary: "101", position: "5" }))).toBeInTheDocument();
    flip(4);
    expect(played()).toBe(fill(H.play.status.wrong, { flips: "4, 5", binary: "001", position: "1", wrong: "3" }));
    expect(screen.getByText(fill(H.word.message, { bits: "1111", mark: "✗" }))).toBeInTheDocument();
    act(() => fireEvent.click(screen.getByRole("button", { name: H.play.unflip })));
    expect(played()).toBe(H.play.status.clean);
  });

  it("with the eighth bit mends the eighth itself and finds two flips without mending them", async () => {
    renderWithProviders(<HammingPage />);
    await venn();
    act(() => fireEvent.click(screen.getByRole("switch", { name: H.play.extra })));
    flip(8);
    expect(played()).toBe(H.play.status.mended_extra);
    flip(8);
    flip(4);
    flip(5);
    expect(played()).toBe(fill(H.play.status.refused, { flips: "4, 5", binary: "001" }));
    expect(screen.getByText(H.word.no_message)).toBeInTheDocument();
  });

  it("changes a bit of the message, and sends what three flips leave unseen", async () => {
    renderWithProviders(<HammingPage />);
    await venn();
    act(() => fireEvent.click(screen.getByRole("button", { name: fill(H.play.message_bit, { i: "1", bit: "1" }) })));
    expect(screen.getByText(fill(H.word.message, { bits: "0011", mark: "✓" }))).toBeInTheDocument();
    flip(1);
    flip(2);
    flip(3);
    expect(played()).toBe(fill(H.play.status.unseen, { flips: "1, 2, 3" }));
  });

  it("sets up Hamming's own example and the eighth bit's two flips", async () => {
    renderWithProviders(<HammingPage />);
    await venn();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    await waitFor(() => expect(played()).toBe(fill(H.play.status.mended, { binary: "101", position: "5" })));
    expect(screen.getByText(fill(H.word.message, { bits: "1100", mark: "✓" }))).toBeInTheDocument();
    act(() => fireEvent.click(buttons[3]));
    await waitFor(() => expect(played()).toBe(fill(H.play.status.refused, { flips: "4, 5", binary: "001" })));
  });

  it("sends the sample over the line at 2 %, again with new noise, and a text of one's own", async () => {
    renderWithProviders(<HammingPage />);
    await venn();
    expect(line()).toBe(fill(H.line.status, { n: "39", bare: "5", coded: "0", mended: "12" }));
    act(() => fireEvent.click(screen.getByRole("button", { name: H.line.again })));
    expect(line()).toBe(fill(H.line.status, { n: "39", bare: "5", coded: "1", mended: "8" }));
    setSlider(H.line.noise, "0");
    expect(line()).toBe(fill(H.line.status, { n: "39", bare: "0", coded: "0", mended: "0" }));
    act(() => fireEvent.change(screen.getByRole("textbox", { name: H.line.text }), { target: { value: "" } }));
    expect(line()).toBe(H.line.status_empty);
  });

  it("previews the word in its circles, no controls", async () => {
    renderWithProviders(<HammingPreview paused />);
    expect(await screen.findByRole("img", { name: H.view_venn })).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

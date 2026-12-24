/**
 * Shorter without loss against a mocked engine whose defaults are the real
 * engine's (`src/test/experiments.ts`): the text, its file, the bars and the
 * trick's chart, every equation explained; the sample's bytes; a text of one's
 * own, one that grows and none; Feldspar's line; the reach of a pointer; a
 * pointer picked; the text put together piece by piece; the file packed again;
 * the check cases' "Set it up"; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { useTried } from "./tried";
import { ZipPage, ZipPreview } from "./zip-page";

const X = E.zip;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const statuses = () => screen.getAllByRole("status").map((element) => element.textContent ?? "");
const text = () => screen.findByRole("img", { name: X.view_text });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const type = (value: string) =>
  act(() => fireEvent.change(screen.getByRole("textbox", { name: X.play.text }), { target: { value } }));
const choose = (value: string) =>
  act(() => fireEvent.change(screen.getByRole("combobox", { name: X.play.source }), { target: { value } }));
const pointer = (back: string, length: string) => fill(X.file.pointer, { back, length });
const shorter = (raw: string, packed: string) => fill(X.play.status.shorter, { raw, packed });

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("shorter without loss", () => {
  it("draws the text, its file and the bars, every equation explained, the sample's bytes told", async () => {
    renderWithProviders(<ZipPage />);
    await text();
    for (const view of [X.view_sizes, X.view_again, X.view_course]) {
      expect(screen.getByRole("img", { name: view })).toBeInTheDocument();
    }
    // Three in the model, one in how it is computed, five check cases.
    expect(legends()).toHaveLength(9);
    expect(statuses()[0]).toBe(shorter("160", "82"));
    expect(screen.getByText(fill(X.sizes.words, { n: "104" }))).toBeInTheDocument();
    expect(screen.getByText(fill(X.sizes.pointers, { n: "85" }))).toBeInTheDocument();
    // Unpacked from the bits, the verse is itself again.
    expect(screen.getByText(X.play.sample)).toBeInTheDocument();
  });

  it("packs a text of one's own, says so when it grows, and waits for one", async () => {
    renderWithProviders(<ZipPage />);
    await text();
    type("round and round and round");
    expect(screen.getByRole("button", { name: pointer("10", "15") })).toBeInTheDocument();
    type("xyz");
    expect(statuses()[0]).toBe(fill(X.play.status.longer, { raw: "3", packed: "5" }));
    expect(screen.getByText(X.again.rare_none)).toBeInTheDocument();
    type("");
    expect(statuses()[0]).toBe(X.play.status.empty);
    expect(screen.queryByRole("img", { name: X.view_text })).not.toBeInTheDocument();
  });

  it("writes Feldspar's line as six letters, a pointer into itself and an exclamation mark", async () => {
    renderWithProviders(<ZipPage />);
    await text();
    choose("blah");
    expect(statuses()[0]).toBe(shorter("25", "10"));
    expect(screen.getByRole("button", { name: pointer("5", "18") })).toHaveAttribute("aria-pressed", "true");
    expect(screen.queryByRole("textbox", { name: X.play.text })).not.toBeInTheDocument();
    // Packed again it only grows, and few files can be shortened that far.
    expect(statuses()).toContain(fill(X.again.first, { raw: "25", once: "10", last: "18" }));
    expect(screen.getByText(fill(X.again.rare, { raw: "25", saved: "15", power: "³⁶" }))).toBeInTheDocument();
  });

  it("names the packing that gave the shortest file where a further one helps", async () => {
    renderWithProviders(<ZipPage />);
    await text();
    type("a".repeat(180));
    setSlider(X.play.back, "0");
    expect(statuses()).toContain(fill(X.again.later, { once: "36", k: "2", least: "32" }));
  });

  it("finds no repeat with a pointer that reaches too short, and none in drawn letters", async () => {
    renderWithProviders(<ZipPage />);
    await text();
    setSlider(X.play.back, "0");
    expect(statuses()[0]).toBe(shorter("160", "104"));
    setSlider(X.play.back, "1000");
    choose("letters");
    expect(statuses()[0]).toBe(shorter("120", "87"));
    expect(screen.queryAllByRole("button", { name: /go back|back, copy/i })).toHaveLength(0);
  });

  it("marks the pointer that is pressed", async () => {
    renderWithProviders(<ZipPage />);
    await text();
    // The longest is marked first.
    expect(screen.getByRole("button", { name: pointer("40", "34") })).toHaveAttribute("aria-pressed", "true");
    press(pointer("39", "22"));
    expect(screen.getByRole("button", { name: pointer("39", "22") })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: pointer("40", "34") })).toHaveAttribute("aria-pressed", "false");
  });

  it("puts the text together piece by piece", async () => {
    renderWithProviders(<ZipPage />);
    await text();
    choose("blah");
    press(X.play.empty_again);
    expect(statuses()[0]).toBe(fill(X.play.status.start, { n: "10" }));
    press(X.play.step);
    expect(statuses()[0]).toBe(fill(X.play.status.letter, { i: "1", all: "8", a: "B" }));
    for (let i = 0; i < 6; i++) press(X.play.step);
    expect(statuses()[0]).toBe(fill(X.play.status.pointer, { i: "7", all: "8", back: "5", length: "18" }));
    press(X.play.step);
    expect(statuses()[0]).toBe(shorter("25", "10"));
  });

  it("sets up the check cases", async () => {
    renderWithProviders(<ZipPage />);
    await text();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(5);
    act(() => fireEvent.click(buttons[2]));
    await waitFor(() => expect(statuses()[0]).toBe(shorter("300", "6")));
    act(() => fireEvent.click(buttons[3]));
    await waitFor(() => expect(statuses()[0]).toBe(fill(X.play.status.longer, { raw: "3", packed: "5" })));
    act(() => fireEvent.click(buttons[4]));
    await waitFor(() => expect(statuses()[0]).toBe(shorter("25", "10")));
  });

  it("previews the text, no controls", async () => {
    renderWithProviders(<ZipPreview paused />);
    expect(await text()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

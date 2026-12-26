/**
 * The page of the picture in pieces against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`):
 * the drawings, every equation explained; the run to its end, one piece at a time, both ways cut and mended again, a line cut
 * in the drawing; a check case's "Set it up"; the preview.
 *
 * Read for a reader who asked for reduced motion, for whom nothing moves until he starts it, so no frame is waited for.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { PacketsPage, PacketsPreview } from "./packets-page";

const X = E.packets;
const P = X.play;
/** The words with their values, the no-break spaces as plain ones: so the search by text reads the page's. */
const fill = (words: string, values: Record<string, string> = {}) =>
  Object.entries(values)
    .reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), words)
    .replaceAll("\u00a0", " ");
const says = (words: string, values?: Record<string, string>) => screen.getByText(fill(words, values));
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const type = (label: string, value: string) => {
  const field = screen.getByRole("textbox", { name: label });
  fireEvent.change(field, { target: { value } });
  fireEvent.blur(field);
};
const net = () => screen.findByRole("group", { name: X.view_net });
const line = (from: string, to: string) =>
  screen.getByRole("button", { name: X.line.replace("{{from}}", from).replace("{{to}}", to) });

beforeEach(() => {
  mockExperiments();
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: query === "(prefers-reduced-motion: reduce)",
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  }));
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("the picture in pieces", () => {
  it("draws the net, the window and the trick, every equation explained, the first piece going out", async () => {
    renderWithProviders(<PacketsPage />);
    await net();
    expect(screen.getByRole("img", { name: X.view_chart })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_trick.replace("{{loss}}", "2") })).toBeInTheDocument();
    // Three in the model, one in the trick, six check cases.
    expect(legends()).toHaveLength(10);
    expect(says(P.status.start)).toBeInTheDocument();
  });

  it("runs to the end at once: whole after 0.93 s, sent 150 times", async () => {
    renderWithProviders(<PacketsPage />);
    await net();
    press(P.end);
    expect(says(P.status.whole, { seconds: "0.93", sent: "150" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: P.end })).toBeDisabled();
    // Other dice, another run.
    press(P.dice);
    press(P.end);
    expect(says(P.status.whole, { seconds: "1.01", sent: "149" })).toBeInTheDocument();
  });

  it("takes 6.75 s without loss when only one piece may be under way", async () => {
    renderWithProviders(<PacketsPage />);
    await net();
    type(`${P.loss} (%)`, "0");
    type(P.most, "1");
    expect(screen.getByRole("button", { name: P.dice })).toBeDisabled();
    press(P.end);
    expect(says(P.status.clean, { seconds: "6.75" })).toBeInTheDocument();
  });

  it("gets no answer with both ways cut, and becomes whole once one is mended", async () => {
    renderWithProviders(<PacketsPage />);
    await net();
    press(P.cut_upper);
    act(() => fireEvent.click(line("C", "E")));
    expect(line("B", "D")).toHaveAttribute("aria-pressed", "true");
    press(P.end);
    expect(screen.getByText(new RegExp(P.status.silent.split(".")[0]))).toBeInTheDocument();
    press(P.mend_lower);
    press(P.end);
    expect(screen.getByRole("button", { name: P.end })).toBeDisabled();
  });

  it("cuts a line with the keyboard too", async () => {
    renderWithProviders(<PacketsPage />);
    await net();
    act(() => fireEvent.keyDown(line("A", "B"), { key: "Enter" }));
    expect(line("A", "B")).toHaveAttribute("aria-pressed", "true");
  });

  it("sets a check case up: one piece at a time, then both lines beyond A cut", async () => {
    renderWithProviders(<PacketsPage />);
    await net();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    press(P.end);
    expect(says(P.status.clean, { seconds: "6.75" })).toBeInTheDocument();
    act(() => fireEvent.click(buttons[3]));
    expect(line("A", "B")).toHaveAttribute("aria-pressed", "true");
    expect(line("A", "C")).toHaveAttribute("aria-pressed", "true");
  });

  it("previews the picture on its way, no controls", async () => {
    renderWithProviders(<PacketsPreview paused />);
    expect(await screen.findByRole("img", { name: X.view_net })).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

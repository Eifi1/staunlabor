/**
 * The page on the can on its edge against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the
 * drawings, every equation explained; the full can held and let go; the can filled where it stands until it falls; too heavy
 * a can; a taller one; a check case's "Set it up"; the preview.
 *
 * Read for a reader who asked for reduced motion, for whom the can falls at once, so no frame is waited for.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { CanedgePage, CanedgePreview } from "./canedge-page";

const X = E.canedge;
const P = X.play;
/** The words with their values, the no-break spaces as plain ones: so the search by text reads the page's. */
const fill = (words: string, values: Record<string, string> = {}) =>
  Object.entries(values)
    .reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), words)
    .replaceAll("\u00a0", " ");
const type = (label: string, unit: string, value: string) => {
  const field = screen.getByRole("textbox", { name: `${label} (${unit})` });
  fireEvent.change(field, { target: { value } });
  fireEvent.blur(field);
};
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const can = () => screen.findByRole("img", { name: X.view_edge });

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

describe("the can on its edge", () => {
  it("draws the can, the chart and the three cans, every equation explained, the full can held", async () => {
    renderWithProviders(<CanedgePage />);
    await can();
    expect(screen.getByRole("img", { name: X.view_chart })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_trick })).toBeInTheDocument();
    // One in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(9);
    expect(screen.getByText(fill(P.status.held_beside, { mm: "7.5" }))).toBeInTheDocument();
  });

  it("lets the full can fall, and takes it up again", async () => {
    renderWithProviders(<CanedgePage />);
    await can();
    press(P.let_go);
    expect(await screen.findByText(fill(P.status.too_much, { mm: "7.5" }))).toBeInTheDocument();
    press(P.hold);
    expect(await screen.findByText(fill(P.status.held_beside, { mm: "7.5" }))).toBeInTheDocument();
  });

  it("stands a third full, is filled where it stands, and falls once too little is left", async () => {
    renderWithProviders(<CanedgePage />);
    await can();
    type(P.water, "ml", "100");
    expect(await screen.findByText(fill(P.status.held_over, { mm: "5.4" }))).toBeInTheDocument();
    press(P.let_go);
    expect(await screen.findByText(fill(P.status.stands, { mm: "5.4" }))).toBeInTheDocument();
    type(P.water, "ml", "200");
    expect(await screen.findByText(fill(P.status.stands, { mm: "1.3" }))).toBeInTheDocument();
    type(P.water, "ml", "0");
    expect(await screen.findByText(fill(P.status.too_little, { mm: "8.4" }))).toBeInTheDocument();
  });

  it("says when a can is too heavy to stand with any amount", async () => {
    renderWithProviders(<CanedgePage />);
    await can();
    act(() => fireEvent.click(screen.getByRole("radio", { name: /500/ })));
    type(P.shell, "g", "40");
    press(P.let_go);
    expect(await screen.findByText(fill(P.status.never))).toBeInTheDocument();
  });

  it("sets a check case up: 210 ml in the 355 ml can, held", async () => {
    renderWithProviders(<CanedgePage />);
    await can();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[2]));
    expect(await screen.findByText(fill(P.status.held_over, { mm: "0.5" }))).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: /355/ })).toBeChecked();
  });

  it("previews the standing can, no controls", async () => {
    renderWithProviders(<CanedgePreview paused />);
    expect(await can()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

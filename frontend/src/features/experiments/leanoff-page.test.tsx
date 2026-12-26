/**
 * The page on leaning out of the bend against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; the start's rider inside; in line and outside at a
 * press; a tyre without a width; ridden slowly; more than the tyres hold; a check case's "Set it up"; the preview.
 *
 * Read for a reader who asked for reduced motion, for whom the rider changes his seat at once, so no frame is waited for.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { LeanoffPage, LeanoffPreview } from "./leanoff-page";

const X = E.leanoff;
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
const sit = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const bend = () => screen.findByRole("img", { name: X.view_bend });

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

describe("leaning out of the bend", () => {
  it("draws the bike, the chart and the three riders, every equation explained, the start's rider inside", async () => {
    renderWithProviders(<LeanoffPage />);
    await bend();
    expect(screen.getByRole("img", { name: X.view_chart })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_trick })).toBeInTheDocument();
    // Three in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(10);
    const inside = { lean: "42.7", inline: "48.3", apart: "5.6" };
    expect(screen.getByText(fill(P.status.inside, inside))).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: P.seats.inside })).toBeChecked();
  });

  it("puts the rider in line and outside at a press", async () => {
    renderWithProviders(<LeanoffPage />);
    await bend();
    sit(P.seats.inline);
    expect(await screen.findByText(fill(P.status.inline, { lean: "48.3", added: "6.0" }))).toBeInTheDocument();
    sit(P.seats.outside);
    const outside = { lean: "51.9", inline: "48.3", apart: "3.6" };
    expect(await screen.findByText(fill(P.status.outside, outside))).toBeInTheDocument();
  });

  it("leans as the line does without a tyre's width, and outwards when ridden slowly", async () => {
    renderWithProviders(<LeanoffPage />);
    await bend();
    type(P.speed, "km/h", "20");
    expect(await screen.findByText(fill(P.status.away, { lean: "2.5" }))).toBeInTheDocument();
    type(P.speed, "km/h", "90");
    type(P.tyre, "cm", "0");
    sit(P.seats.inline);
    expect(await screen.findByText(fill(P.status.even, { lean: "42.3" }))).toBeInTheDocument();
  });

  it("says when the bend asks for more than the tyres hold", async () => {
    renderWithProviders(<LeanoffPage />);
    await bend();
    type(P.speed, "km/h", "120");
    const slides = { needs: "1.62", grip: "1.2", kmh: "103" };
    expect(await screen.findByText(fill(P.status.slides, slides))).toBeInTheDocument();
  });

  it("sets a check case up: the bend of 10 m at 36 km/h", async () => {
    renderWithProviders(<LeanoffPage />);
    await bend();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    expect(await screen.findByText(fill(P.status.even, { lean: "45.6" }))).toBeInTheDocument();
  });

  it("previews the bend, no controls", async () => {
    renderWithProviders(<LeanoffPreview paused />);
    expect(await bend()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

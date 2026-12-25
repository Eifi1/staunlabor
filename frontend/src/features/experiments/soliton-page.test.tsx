/**
 * The page on the wave that does not spread against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; the meeting's 28 cm and not 52; two crests where
 * the waves are more alike; the lone wave, the one that spreads and the one that steepens; a check case's "Set it up";
 * the preview.
 *
 * Read for a reader who asked for reduced motion, so nothing moves until something is set; what is read does not wait
 * for the ride.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { SolitonPage, SolitonPreview } from "./soliton-page";

const X = E.soliton;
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
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const scene = () => screen.findByRole("img", { name: X.view_two });

beforeEach(() => {
  mockExperiments();
  // jsdom has no matchMedia; here it answers as a reader's browser who asked for reduced motion.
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

describe("the wave that does not spread", () => {
  it("draws the canal, the rows and the three heights, every equation explained, 28 cm at the meeting", async () => {
    renderWithProviders(<SolitonPage />);
    await scene();
    expect(screen.getByRole("img", { name: X.view_rows })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_heights })).toBeInTheDocument();
    // Four in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    const met = { gain: "0.40", meet: "28", sum: "52", jump: "3.0", back: "5.4" };
    expect(screen.getByText(fill(P.status.one_crest, met))).toBeInTheDocument();
  });

  it("goes to the meeting, halfway through the ride", async () => {
    renderWithProviders(<SolitonPage />);
    await scene();
    press(P.to_meeting);
    expect(await screen.findByText(fill(P.clock, { t: "85 s", d: "322 m" }))).toBeInTheDocument();
  });

  it("keeps two crests where the waves are more alike", async () => {
    renderWithProviders(<SolitonPage />);
    await scene();
    type(P.share, "%", "80");
    const met = { gain: "0.11", meet: "8", jump: "6.9", back: "7.7" };
    expect(await screen.findByText(fill(P.status.two_crests, met))).toBeInTheDocument();
  });

  it("lets one wave run on, and only one effect undo it", async () => {
    renderWithProviders(<SolitonPage />);
    await scene();
    pick(P.kinds.alone);
    expect(await screen.findByRole("img", { name: X.view_alone })).toBeInTheDocument();
    expect(screen.getByText(fill(P.status.alone, { d: "269 m", h: "40", v: "14.4" }))).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: P.to_meeting })).not.toBeInTheDocument();
    pick(P.kinds.spread);
    expect(await screen.findByText(fill(P.status.spread, { t: "67 s", h: "17", h0: "40" }))).toBeInTheDocument();
    pick(P.kinds.steep);
    expect(await screen.findByText(fill(P.status.steep, { t: "1.8 s", d: "7 m" }))).toBeInTheDocument();
  });

  it("sets a check case up: the front that steepens", async () => {
    renderWithProviders(<SolitonPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[5]));
    expect(await screen.findByRole("img", { name: X.view_steep })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: P.kinds.steep })).toBeChecked();
  });

  it("previews the two waves, no controls", async () => {
    renderWithProviders(<SolitonPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

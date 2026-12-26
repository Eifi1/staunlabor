/**
 * The right gear's page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the
 * drawings, every equation explained; the start's gear too hard at 5 %; the button that shifts to the right one; a gear
 * as good, one too easy, one that stands still; the easiest that is still too hard, and none at all; a check case's "Set
 * it up"; the preview.
 *
 * Read for a reader who asked for reduced motion, for whom the pedals stand until Start, so no frame is waited for.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { BicyclegearsPage, BicyclegearsPreview } from "./bicyclegears-page";

const X = E.bicyclegears;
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
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const drive = () => screen.findByRole("img", { name: X.view_drive });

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

describe("the right gear for the hill", () => {
  it("draws the drive, the gears and the legs, every equation explained, the start's gear too hard", async () => {
    renderWithProviders(<BicyclegearsPage />);
    await drive();
    expect(screen.getByRole("img", { name: X.view_chart })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_legs })).toBeInTheDocument();
    // Four in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    const heavy = { gear: "50/22", rpm: "34", kmh: "9.8", right: "34/25", most: "13.4" };
    expect(screen.getByText(fill(P.status.heavy, heavy))).toBeInTheDocument();
  });

  it("shifts to the right gear at a press", async () => {
    renderWithProviders(<BicyclegearsPage />);
    await drive();
    act(() => fireEvent.click(screen.getByRole("button", { name: P.shift })));
    expect(
      await screen.findByText(fill(P.status.right, { gear: "34/25", rpm: "78", kmh: "13.4" })),
    ).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "34" })).toBeChecked();
    expect(screen.getByRole("radio", { name: "25" })).toBeChecked();
    expect(screen.getByRole("button", { name: P.shift })).toBeDisabled();
  });

  it("tells a gear as good, one too easy and one that stands still", async () => {
    renderWithProviders(<BicyclegearsPage />);
    await drive();
    pick("34");
    expect(await screen.findByText(fill(P.status.near, { gear: "34/22", right: "34/25" }))).toBeInTheDocument();
    pick("32");
    const light = { gear: "34/32", rpm: "94", kmh: "12.6", right: "34/25", most: "13.4" };
    expect(await screen.findByText(fill(P.status.light, light))).toBeInTheDocument();
    pick("50");
    pick("15");
    expect(await screen.findByText(fill(P.status.stuck, { gear: "50/15", right: "34/25" }))).toBeInTheDocument();
  });

  it("says when even the easiest gear is too hard, and when none turns", async () => {
    renderWithProviders(<BicyclegearsPage />);
    await drive();
    type(P.slope, "%", "10");
    act(() => fireEvent.click(screen.getByRole("button", { name: P.shift })));
    const lowest = { gear: "34/32", rpm: "49", top: "74", kmh: "6.6" };
    expect(await screen.findByText(fill(P.status.lowest, lowest))).toBeInTheDocument();
    type(P.slope, "%", "20");
    expect(await screen.findByText(fill(P.status.none))).toBeInTheDocument();
  });

  it("sets a check case up: 175 W on the flat", async () => {
    renderWithProviders(<BicyclegearsPage />);
    await drive();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    expect(
      await screen.findByText(fill(P.status.right, { gear: "50/15", rpm: "77", kmh: "32.5" })),
    ).toBeInTheDocument();
  });

  it("previews the drive, no controls", async () => {
    renderWithProviders(<BicyclegearsPreview paused />);
    expect(await drive()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

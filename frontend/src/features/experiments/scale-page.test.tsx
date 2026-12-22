/**
 * The chain falling on a scale's page against a mocked engine whose answer is
 * the real engine's (`src/test/experiments.ts`): the scene and the trick's
 * drawing, every equation explained; ready, the foot on the pan; the ball chain
 * reading beyond the chart's top; the check cases' "Set it up", half-way at
 * three times the pile and the ball chain held at 0.5 s; and the preview.
 *
 * The twin waits to be let go; once it runs, its clock moves, so the tests
 * read what does not move with it: the status before the fall or at a check
 * case's held moment, and the drawings' labels.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { ScalePage, ScalePreview } from "./scale-page";
import { G } from "./simulate/constants";
import { chainOf, moment } from "./simulate/scale";

const S = E.scale;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The line under the sliders: ready, falling, or landed. */
const status = () => screen.getAllByRole("status").find((element) => element.matches("p.text-primary"))?.textContent;
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const scene = () => screen.findByRole("img", { name: S.view_scene });
const grams = (n: number) => ((n / G) * 1000).toFixed(0);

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

describe("the chain falling on a scale", () => {
  it("draws the scene and the trick, every equation explained, the chain ready with its foot on the pan", async () => {
    renderWithProviders(<ScalePage />);
    await scene();
    expect(screen.getByLabelText(S.view_trick)).toBeInTheDocument();
    // Six in the model, two in how it is computed, five check cases.
    expect(legends()).toHaveLength(13);
    expect(status()).toBe(fill(S.play.status.ready, { length: "1.00", mass: "100" }));
    expect(screen.getByText(S.model.three_numbers)).toBeInTheDocument();
    expect(screen.getByText(S.model.ball_reading)).toBeInTheDocument();
    expect(screen.getByText(S.sweet.numbers)).toBeInTheDocument();
    // The ideal chain stays within three weights: no label for a reading off the chart.
    expect(screen.queryByText(fill(S.chart.beyond, { n: "3.0" }))).not.toBeInTheDocument();
  });

  it("as a ball chain reads beyond the chart's top at the last link", async () => {
    renderWithProviders(<ScalePage />);
    await scene();
    pick(S.play.ball);
    await waitFor(() => expect(screen.getAllByText(fill(S.chart.beyond, { n: "10.5" }))).not.toHaveLength(0));
    expect(status()).toBe(fill(S.play.status.ready, { length: "1.00", mass: "100" }));
  });

  it("sets up half the fall at three times the pile, and the ball chain held at 0.5 s", async () => {
    renderWithProviders(<ScalePage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(5);
    act(() => fireEvent.click(buttons[0]));
    await waitFor(() =>
      expect(status()).toBe(fill(S.play.status.falling, { pile: "25", reading: "75", ratio: "3.00" })),
    );
    act(() => fireEvent.click(buttons[4]));
    const held = moment(chainOf("ball", 1.898, 0.0296), 0.5);
    const ratio = (held.reading_n / held.pile_n).toFixed(2);
    await waitFor(() =>
      expect(status()).toBe(
        fill(S.play.status.falling, { pile: grams(held.pile_n), reading: grams(held.reading_n), ratio }),
      ),
    );
    expect(screen.getAllByText(fill(S.chart.beyond, { n: "12.7" }))).not.toHaveLength(0);
  });

  it("previews the page's chain, no controls", async () => {
    renderWithProviders(<ScalePreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

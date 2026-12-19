/**
 * The ball in the loop's page against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the track, the push round the loop and
 * the trick's drawing, every equation explained; the page's solid ball falling
 * off from 36 cm at 157.6°; "Just enough" taking it round from 37.8 cm; the
 * block making it from 36 cm; rolling back from 10 cm; rails that make the ball
 * need more; the check cases' "Set it up"; and the preview.
 *
 * The twin waits for a reader who asked for reduced motion, so no frame runs.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { LoopPage, LoopPreview } from "./loop-page";

const L = E.loop;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The play's line under the sliders: through, off and where, or back. */
const status = () =>
  screen.getAllByRole("status").find((element) => / cm\./.test(element.textContent ?? ""))?.textContent;
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const scene = () => screen.findByRole("img", { name: L.view_scene });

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

describe("the ball in the loop", () => {
  it("draws the track, the push and the trick, every equation explained, the ball falling off from 36 cm", async () => {
    renderWithProviders(<LoopPage />);
    await scene();
    expect(screen.getByRole("img", { name: L.view_push })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: L.view_trick })).toBeInTheDocument();
    // Seven in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(14);
    expect(status()).toBe(fill(L.play.status.falls, { phi: "157.6", h: "26.9", land: "247.3", least: "37.8" }));
    expect(screen.getByText(L.model.least_numbers)).toBeInTheDocument();
    expect(screen.getByText(L.model.leave_numbers)).toBeInTheDocument();
    expect(screen.getByText(L.sweet.numbers)).toBeInTheDocument();
    expect(screen.getByText(fill(L.trick.dot, { r: "2.70" }))).toBeInTheDocument();
  });

  it("takes the ball round from just enough, and the block from 36 cm", async () => {
    renderWithProviders(<LoopPage />);
    await scene();
    press(L.play.just_enough);
    await waitFor(() => expect(status()).toBe(fill(L.play.status.through, { v: "1.17", g: "0.00", least: "37.8" })));
    setSlider(L.play.start, "36");
    pick(L.play.block);
    await waitFor(() => expect(status()).toBe(fill(L.play.status.through, { v: "1.25", g: "0.14", least: "35.0" })));
    expect(screen.getByRole("slider", { name: L.play.gap })).toBeDisabled();
  });

  it("rolls back from under the middle, and needs more on rails", async () => {
    renderWithProviders(<LoopPage />);
    await scene();
    setSlider(L.play.start, "10");
    await waitFor(() => expect(status()).toBe(fill(L.play.status.back, { phi: "73.4", least: "37.8" })));
    expect(screen.getByText(L.play.not_reached)).toBeInTheDocument();
    setSlider(L.play.start, "36");
    setSlider(L.play.gap, "14.1");
    await waitFor(() =>
      expect(status()).toBe(fill(L.play.status.falls, { phi: "143.2", h: "25.7", land: "290.5", least: "41.4" })),
    );
  });

  it("sets up the block's and the right-angled trough's cases", async () => {
    renderWithProviders(<LoopPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    await waitFor(() => expect(status()).toBe(fill(L.play.status.through, { v: "1.17", g: "0.00", least: "35.0" })));
    act(() => fireEvent.click(buttons[3]));
    await waitFor(() => expect(status()).toBe(fill(L.play.status.through, { v: "1.45", g: "0.12", least: "55.9" })));
  });

  it("previews the ball let go, no controls", async () => {
    renderWithProviders(<LoopPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

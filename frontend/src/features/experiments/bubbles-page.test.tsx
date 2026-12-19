/**
 * Bubbles in thick oil's page against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the column and the trick's drawing,
 * every equation explained; the 6 mm bubble catching the 4 mm one after
 * 17.7 s, 22.7 cm up; equal bubbles keeping 12.7 cm apart; twice the size, four
 * times as fast; a rigid surface; a smaller second falling behind, a late one
 * missing, two at once merging at the nozzle; the check cases' "Set it up"; and
 * the preview.
 *
 * The twin waits for a reader who asked for reduced motion, so no frame runs.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { BubblesPage, BubblesPreview } from "./bubbles-page";

const B = E.bubbles;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The play's line under the sliders: when and where the second catches the first, or why not. */
const status = () =>
  screen.getAllByRole("status").find((element) => / cm|mm\/s/.test(element.textContent ?? ""))?.textContent;
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const scene = () => screen.findByRole("img", { name: B.view_scene });
const caught = (ratio: string, t: string, h: string, d: string, v: string) =>
  fill(B.play.status.caught, { ratio, t, h, d, v });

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

describe("bubbles in thick oil", () => {
  it("draws the column and the trick, every equation explained, the 6 mm bubble catching the 4 mm one", async () => {
    renderWithProviders(<BubblesPage />);
    await scene();
    expect(screen.getByRole("img", { name: B.view_trick })).toBeInTheDocument();
    // Five in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    expect(status()).toBe(caught("2.25", "17.7", "22.7", "6.5", "34.9"));
    expect(screen.getByText(B.model.hadamard_numbers)).toBeInTheDocument();
    expect(screen.getByText(B.model.catch_numbers)).toBeInTheDocument();
    expect(screen.getByText(B.sweet.numbers)).toBeInTheDocument();
    expect(screen.getByText(fill(B.trick.dot, { n: "2", v: "29.4" }))).toBeInTheDocument();
  });

  it("keeps equal bubbles 12.7 cm apart, and twice the size rises four times as fast", async () => {
    renderWithProviders(<BubblesPage />);
    await scene();
    press(B.play.equal);
    await waitFor(() => expect(status()).toBe(fill(B.play.status.equal, { v: "13.1", gap: "12.7" })));
    expect(screen.getByText(B.play.never)).toBeInTheDocument();
    // Twice 4 mm is past the slider's 6 mm: the first is halved instead, 2 mm ahead of 4 mm.
    press(B.play.double);
    await waitFor(() => expect(status()).toBe(caught("4.00", "13.0", "4.0", "4.2", "14.1")));
  });

  it("with a rigid surface every bubble is slower, the catch lower", async () => {
    renderWithProviders(<BubblesPage />);
    await scene();
    pick(B.play.surface_rigid);
    await waitFor(() => expect(status()).toBe(caught("2.25", "17.5", "14.9", "6.5", "23.3")));
    expect(screen.getAllByText(B.play.clean_only)).toHaveLength(2);
  });

  it("a smaller second falls behind, a late one misses, two together merge at the nozzle", async () => {
    renderWithProviders(<BubblesPage />);
    await scene();
    setSlider(B.play.second, "2");
    await waitFor(() => expect(status()).toBe(fill(B.play.status.behind, { ratio: "0.25", gap: "78.0" })));
    setSlider(B.play.second, "6");
    setSlider(B.play.delay, "60");
    await waitFor(() => expect(status()).toBe(fill(B.play.status.too_late, { ratio: "2.25", gap: "50.8" })));
    setSlider(B.play.delay, "0");
    await waitFor(() => expect(status()).toBe(fill(B.play.status.at_once, { d: "6.5", v: "34.9" })));
  });

  it("sets up the rigid sphere's and the equal bubbles' cases", async () => {
    renderWithProviders(<BubblesPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[5]));
    await waitFor(() => expect(status()).toBe(fill(B.play.status.equal, { v: "13.1", gap: "12.7" })));
    act(() => fireEvent.click(buttons[1]));
    await waitFor(() => expect(status()).toBe(caught("2.25", "17.5", "14.9", "6.5", "23.3")));
  });

  it("previews the two bubbles rising, no controls", async () => {
    renderWithProviders(<BubblesPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

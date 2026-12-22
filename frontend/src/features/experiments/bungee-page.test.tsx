/**
 * The bungee jump's page against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the scene, the fall and the trick's
 * drawing, every equation explained; ready on the bridge, 4.19 weights at
 * 39.3 m; a 60 m rope from the 50 m bridge into the water; the rope's mass left
 * out; the check cases' "Set it up"; and the preview.
 *
 * The twin waits for its jump; once it runs, its clock moves, so the tests
 * read what does not move with it: the status before the jump or with the
 * jumper in the water, and the drawings' labels.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { BungeePage, BungeePreview } from "./bungee-page";

const B = E.bungee;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The line under the sliders: ready, falling, stretching, bouncing, hanging, or in the water. */
const status = () => screen.getAllByRole("status").find((element) => element.matches("p.text-primary"))?.textContent;
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const scene = () => screen.findByRole("img", { name: B.view_scene });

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

describe("the bungee jump", () => {
  it("draws the bridge, the fall and the trick, every equation explained, the jumper ready on the bridge", async () => {
    renderWithProviders(<BungeePage />);
    await scene();
    // The fall's drawing stands in the mathematical background, folded at first: found by its label.
    expect(screen.getByLabelText(B.view_fall)).toBeInTheDocument();
    expect(screen.getByLabelText(B.view_trick)).toBeInTheDocument();
    // Six in the model, one in how it is computed, five check cases.
    expect(legends()).toHaveLength(12);
    expect(status()).toBe(fill(B.play.status.ready, { kg: "75", cords: "4", rope: "20", mass: "16.7", height: "50" }));
    expect(screen.getByText(B.model.speed_numbers)).toBeInTheDocument();
    expect(screen.getByText(B.model.energy_numbers)).toBeInTheDocument();
    expect(screen.getByText(B.sweet.numbers)).toBeInTheDocument();
    expect(screen.getByText(fill(B.trick.now, { n: "4.19" }))).toBeInTheDocument();
    expect(screen.getByText(fill(B.trick.mit, { n: "3.86" }))).toBeInTheDocument();
    expect(screen.getByText(fill(B.trick.riffi, { n: "3.39" }))).toBeInTheDocument();
    expect(screen.getByText(fill(B.fall.end, { g: "1.117" }))).toBeInTheDocument();
  });

  it("sends a 60 m rope from the 50 m bridge into the water", async () => {
    renderWithProviders(<BungeePage />);
    await scene();
    setSlider(B.play.rope, "60");
    await waitFor(() => expect(status()).toBe(fill(B.play.status.water, { lowest: "119.8", depth: "69.8" })));
    setSlider(B.play.rope, "20");
    setSlider(B.play.cords, "1");
    await waitFor(() => expect(status()).toBe(fill(B.play.status.water, { lowest: "71.3", depth: "21.3" })));
  });

  it("without the rope's mass falls at 1 g and is jerked with 4.11 weights", async () => {
    renderWithProviders(<BungeePage />);
    await scene();
    pick(B.play.mass_off);
    await waitFor(() => expect(screen.getByText(fill(B.trick.now, { n: "4.11" }))).toBeInTheDocument());
    expect(screen.getByText(fill(B.fall.end, { g: "1.000" }))).toBeInTheDocument();
    expect(status()).toBe(fill(B.play.status.ready, { kg: "75", cords: "4", rope: "20", mass: "0.0", height: "50" }));
  });

  it("sets up MIT's example and the rope as heavy as its jumper", async () => {
    renderWithProviders(<BungeePage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(5);
    act(() => fireEvent.click(buttons[0]));
    await waitFor(() => expect(screen.getAllByText(fill(B.trick.now, { n: "3.86" }))).not.toHaveLength(0));
    act(() => fireEvent.click(buttons[3]));
    await waitFor(() => expect(screen.getByText(fill(B.fall.end, { g: "1.625" }))).toBeInTheDocument());
  });

  it("previews the page's jump, no controls", async () => {
    renderWithProviders(<BungeePreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

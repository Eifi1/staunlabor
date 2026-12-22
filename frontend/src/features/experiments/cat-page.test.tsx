/**
 * The falling cat's page against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the scene and the trick's drawing,
 * every equation explained; ready upside down at 50.8 cm, 157.8° a round at
 * 60°; the bend for 180°; the astronaut floating, 228.7° at 60°; a round too
 * slow; the check cases' "Set it up"; and the preview.
 *
 * The twin waits to be let go; once it runs, its clock moves, so the tests
 * read what does not move with it: the status before the release, the
 * figures and the drawings' labels.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { CatPage, CatPreview } from "./cat-page";

const C = E.cat;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The line under the sliders: ready, turning, falling, landed, or floating. */
const status = () => screen.getAllByRole("status").find((element) => element.matches("p.text-primary"))?.textContent;
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const scene = () => screen.findByRole("img", { name: C.view_scene });
const now = (turn: string) => screen.getByText(fill(C.trick.now, { turn }));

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

describe("the cat that turns as it falls", () => {
  it("draws the cat and the trick, every equation explained, the cat ready upside down", async () => {
    renderWithProviders(<CatPage />);
    await scene();
    expect(screen.getByLabelText(C.view_trick)).toBeInTheDocument();
    // Seven in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(14);
    expect(status()).toBe(fill(C.play.status.ready, { height: "50.8", bend: "60.0" }));
    expect(screen.getByText(C.model.connection_numbers)).toBeInTheDocument();
    expect(screen.getByText(C.model.fall_numbers)).toBeInTheDocument();
    expect(screen.getByText(C.sweet.numbers)).toBeInTheDocument();
    expect(now("157.8")).toBeInTheDocument();
    expect(screen.getByText(fill(C.scene.turn, { turn: "0.0" }))).toBeInTheDocument();
  });

  it("bends the cat for half a turn in one round, and past it at 90°", async () => {
    renderWithProviders(<CatPage />);
    await scene();
    act(() => fireEvent.click(screen.getByRole("button", { name: C.play.flip })));
    await waitFor(() => expect(now("180.0")).toBeInTheDocument());
    expect(status()).toBe(fill(C.play.status.ready, { height: "50.8", bend: "67.3" }));
    setSlider(C.play.bend, "90");
    await waitFor(() => expect(now("237.8")).toBeInTheDocument());
  });

  it("floats the astronaut, whose thinner halves turn 228.7° a round at 60°", async () => {
    renderWithProviders(<CatPage />);
    await scene();
    pick(C.play.body_astronaut);
    await waitFor(() => expect(status()).toBe(fill(C.play.status.ready_float, { bend: "60.0" })));
    expect(now("228.7")).toBeInTheDocument();
    expect(screen.getByText(C.scene.weightless)).toBeInTheDocument();
    expect(screen.queryByRole("slider", { name: C.play.drop })).not.toBeInTheDocument();
  });

  it("sets up the bend for half a turn and halves with α = 1", async () => {
    renderWithProviders(<CatPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    await waitFor(() => expect(screen.getAllByText(fill(C.trick.now, { turn: "180.0" }))).not.toHaveLength(0));
    act(() => fireEvent.click(buttons[3]));
    await waitFor(() => expect(screen.getAllByText(fill(C.trick.now, { turn: "48.2" }))).not.toHaveLength(0));
  });

  it("previews the page's cat, no controls", async () => {
    renderWithProviders(<CatPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

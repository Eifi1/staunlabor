/**
 * "Which machine pays more often?" against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the machines and both charts drawn, every equation explained; coins put in by hand;
 * a rule playing the first round out, its chances uncovered; the test's length and "Best test"; machines that pay
 * alike; a hundred players at a press; the check cases' "Set it up"; the preview.
 *
 * The rule's play is read for a reader who asked for reduced motion, for whom it plays the round out at once.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { BanditPage, BanditPreview } from "./bandit-page";

const M = E.bandit;
const fill = (line: string, values: Record<string, string | number>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, String(value)), line);
/** The two cards' own lines: the round's first, then the test's. */
const statuses = () => [...document.querySelectorAll("p[role=status]")].map((line) => line.textContent ?? "");
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const shown = () => screen.findByRole("img", { name: M.view.machines });
/** A figure tile's text, found by its label. */
const tile = (label: string) => screen.getByText(label).closest(".\\@container")?.textContent ?? "";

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

describe("which machine pays more often", () => {
  it("draws the machines and the charts, every equation explained, the chances hidden", async () => {
    renderWithProviders(<BanditPage />);
    await shown();
    expect(statuses()).toEqual([fill(M.round.status.first, { n: 50 }), M.play.status.short]);
    expect(screen.getByRole("img", { name: M.view.bill })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: M.view.trick })).toBeInTheDocument();
    expect(screen.queryByTestId("chance")).not.toBeInTheDocument();
    expect(screen.getByText(M.players.empty)).toBeInTheDocument();
    // Five in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    expect(tile(M.play.waste)).toContain("6.6");
  });

  it("takes coins by hand and says which machine is ahead or not yet tried", async () => {
    renderWithProviders(<BanditPage />);
    await shown();
    press(M.round.put_a);
    expect(statuses()[0]).toContain(fill(M.round.status.never, { name: "B" }));
    press(M.round.put_b);
    const machines = screen.getByRole("img", { name: M.view.machines });
    expect(within(machines).queryAllByTestId(/point|blank/)).toHaveLength(2);
    press(M.round.again);
    expect(statuses()[0]).toBe(fill(M.round.status.first, { n: 50 }));
    expect(within(machines).queryAllByTestId(/point|blank/)).toHaveLength(0);
  });

  it("lets the rule that tests first play the round out: 13 points, 7 coins in the worse, the chances uncovered", async () => {
    renderWithProviders(<BanditPage />);
    await shown();
    press("Start");
    const over = fill(M.round.status.over, { points: 13, better: "B", best: "25.0", wasted: 7 });
    await waitFor(() => expect(statuses()[0]).toBe(over));
    expect(screen.getAllByTestId("chance")).toHaveLength(2);
    expect(screen.getByText(fill(M.machine.pays, { pct: 23 }))).toBeInTheDocument();
    expect(screen.getByRole("button", { name: M.round.put_a })).toBeDisabled();
    press(M.round.new);
    await waitFor(() => expect(statuses()[0]).toBe(fill(M.round.status.first, { n: 50 })));
    expect(screen.queryByTestId("chance")).not.toBeInTheDocument();
  });

  it("sets the best test, 13 coins each, and names a test too long, none and all", async () => {
    renderWithProviders(<BanditPage />);
    await shown();
    press(M.play.best);
    await waitFor(() => expect(sliderText(M.play.tries)).toMatch(/^13\b/));
    expect(statuses()[1]).toBe(M.play.status.best);
    expect(tile(M.play.waste)).toContain("4.9");
    expect(screen.getByRole("button", { name: M.play.best })).toBeDisabled();
    for (const [tries, words] of [
      [30, M.play.status.long],
      [0, M.play.status.none],
      [50, M.play.status.all],
    ] as const) {
      setSlider(M.play.tries, tries);
      await waitFor(() => expect(statuses()[1]).toBe(words));
    }
    expect(tile(M.play.waste)).toContain("10.0");
  });

  it("has nothing to give away where both machines pay alike", async () => {
    renderWithProviders(<BanditPage />);
    await shown();
    setSlider(M.play.chance_a, 40);
    await waitFor(() => expect(statuses()[1]).toBe(M.play.status.alike));
    expect(tile(M.play.waste)).toContain("0.0");
  });

  it("lets a hundred of each rule play, and clears them with other machines", { timeout: 180_000 }, async () => {
    renderWithProviders(<BanditPage />);
    await shown();
    press(M.players.run);
    await waitFor(() => expect(screen.getByRole("img", { name: M.view.players })).toBeInTheDocument(), {
      timeout: 60_000,
    });
    expect(tile(M.players.stuck)).toContain("28");
    expect(tile(M.players.ceiling)).toContain("369");
    expect(screen.getByTestId("line-ucb")).toBeInTheDocument();
    setSlider(M.play.chance_b, 50);
    await waitFor(() => expect(screen.getByText(M.players.empty)).toBeInTheDocument());
  });

  it("sets up the cases: ten coins each, then no test at all", async () => {
    renderWithProviders(<BanditPage />);
    await shown();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    await waitFor(() => expect(sliderText(M.play.tries)).toMatch(/^10\b/));
    expect(tile(M.play.wrong)).toContain("18.6");
    act(() => fireEvent.click(buttons[1]));
    await waitFor(() => expect(statuses()[1]).toBe(M.play.status.none));
  });

  it("previews the machines, no controls", async () => {
    renderWithProviders(<BanditPreview paused />);
    expect(await shown()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

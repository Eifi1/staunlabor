/**
 * Unstirring, its page against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the drop put in, four turns forward
 * smearing it and four back bringing it home, the crank on the keys at the
 * exhibit's pace, a liquid thin enough to leave the model, the check cases'
 * "Set it up", and every equation explained.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { UnstirPage } from "./unstir-page";
import { useTried } from "./tried";

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

afterEach(() => {
  vi.useRealTimers();
});

const turnsText = (turns: string) => E.unstir.play.turns_value.replace("{{turns}}", turns);
const crank = () => screen.getByRole("slider", { name: E.unstir.play.crank });

/** A figure tile's text, found by its label: the label and the number beside it. */
function tile(label: string): string {
  let node: HTMLElement | null = screen.getByText(label);
  while (node && !/\d/.test(node.textContent ?? "")) node = node.parentElement;
  return node?.textContent ?? "";
}

/** The ink's distance from where it was put in, mm, as the tile shows it. */
function apart(): number {
  const match = /([\d.]+)\s*mm/.exec(tile(E.unstir.play.apart));
  return match ? Number(match[1]) : NaN;
}

const frames = async (ms: number) => {
  await act(async () => {
    vi.advanceTimersByTime(ms);
  });
};

describe("unstirring", () => {
  it("puts the drop into the middle of the gap with the crank at its start, every equation explained", async () => {
    renderWithProviders(<UnstirPage />);
    expect(await screen.findByRole("img", { name: E.unstir.view })).toBeInTheDocument();
    expect(crank()).toHaveAttribute("aria-valuetext", turnsText("0.00"));
    expect(apart()).toBe(0);
    // Four in the model, one in how it is computed, five check cases.
    expect(legends()).toHaveLength(10);
  });

  it("smears the drop with four turns and brings it back within a fraction of a millimetre", async () => {
    vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance"] });
    renderWithProviders(<UnstirPage />);
    await screen.findByRole("img", { name: E.unstir.view });
    fireEvent.click(screen.getByRole("button", { name: E.unstir.play.forward }));
    // Four turns at a turn in four seconds.
    await frames(17000);
    expect(crank()).toHaveAttribute("aria-valuetext", turnsText("4.00"));
    // Smeared round the gap: the points centimetres from where they were.
    expect(apart()).toBeGreaterThan(30);
    fireEvent.click(screen.getByRole("button", { name: E.unstir.play.back }));
    await frames(17000);
    expect(crank()).toHaveAttribute("aria-valuetext", turnsText("0.00"));
    // Back, but for the ink's wandering in glycerine: some 0.15 mm.
    expect(apart()).toBeLessThan(0.3);
  }, 30000);

  it("turns the crank a quarter on a page key, at the exhibit's pace", async () => {
    vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance"] });
    renderWithProviders(<UnstirPage />);
    await screen.findByRole("img", { name: E.unstir.view });
    fireEvent.keyDown(crank(), { key: "PageUp" });
    await frames(500);
    // Half a second into a quarter turn that takes one.
    const halfway = Number(crank().getAttribute("aria-valuenow"));
    expect(halfway).toBeGreaterThan(0.1);
    expect(halfway).toBeLessThan(0.15);
    await frames(1000);
    expect(crank()).toHaveAttribute("aria-valuetext", turnsText("0.25"));
    fireEvent.keyDown(crank(), { key: "ArrowLeft" });
    await frames(1000);
    expect(crank()).toHaveAttribute("aria-valuetext", turnsText("0.21"));
  });

  it("says that a liquid as thin as water leaves the model, and puts in a new drop", async () => {
    renderWithProviders(<UnstirPage />);
    await screen.findByRole("img", { name: E.unstir.view });
    expect(screen.queryByText(/^At this viscosity/)).not.toBeInTheDocument();
    // The slider's left end: 1 mPa·s, glycerine's density kept.
    setSlider(E.unstir.change.viscosity, 0);
    expect(
      await screen.findByText(/^At this viscosity the Reynolds number at the exhibit's pace is 891,/),
    ).toBeInTheDocument();
    expect(crank()).toHaveAttribute("aria-valuetext", turnsText("0.00"));
  });

  it("sets up the there-and-back case: glycerine, a new drop, four turns and back", async () => {
    vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance"] });
    renderWithProviders(<UnstirPage />);
    await screen.findByRole("img", { name: E.unstir.view });
    // Honey first, so the case has the liquid to set as well.
    setSlider(E.unstir.change.viscosity, 1);
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(5);
    fireEvent.click(buttons[1]);
    await waitFor(() =>
      expect(screen.getByRole("slider", { name: E.unstir.change.viscosity })).toHaveAttribute(
        "aria-valuetext",
        expect.stringMatching(/^1,?412/),
      ),
    );
    // Four turns forward at the pace take 16 s, and the way back follows at once.
    await frames(16000);
    expect(Number(crank().getAttribute("aria-valuenow"))).toBeGreaterThan(3.9);
    await frames(17000);
    expect(crank()).toHaveAttribute("aria-valuetext", turnsText("0.00"));
    expect(apart()).toBeLessThan(0.3);
  }, 30000);
});

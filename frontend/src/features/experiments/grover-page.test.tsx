/**
 * The page of Grover's search against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`):
 * the drawings, every equation explained; the blind draw at the start; flip and mirror, step by step, to the best round
 * and past it; the measurement; half of the boxes full; a million boxes; the check cases' "Set it up"; the preview.
 *
 * Read for a reader who asked for reduced motion, so every step stands at once.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { GroverPage, GroverPreview } from "./grover-page";

const X = E.grover;
const said = (key: keyof typeof X.play.status, values: Record<string, string> = {}) =>
  Object.entries(values).reduce((text, [name, value]) => text.replaceAll(`{{${name}}}`, value), X.play.status[key]);
const status = () => screen.getAllByRole("status").map((element) => element.textContent);
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const scene = () => screen.findByRole("img", { name: X.view_scene });
const says = (key: keyof typeof X.play.status, values: Record<string, string> = {}) =>
  waitFor(() => expect(status()).toContain(said(key, values)));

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

describe("Grover's search", () => {
  it("draws the bars, the chart and the arrows, every equation explained, and starts with a blind draw", async () => {
    renderWithProviders(<GroverPage />);
    await scene();
    for (const name of [X.view_chart, X.view_turn]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Four in the mathematical background, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    await says("start", { chance: "6.3" });
    press(X.play.measure);
    await says("missed", { under_way: "0", box: "2", chance: "6.3" });
    expect(screen.getByRole("button", { name: X.play.measure })).toBeDisabled();
  });

  it("flips without changing the chance, mirrors, and says when to measure", async () => {
    renderWithProviders(<GroverPage />);
    await scene();
    press(X.play.flip);
    await says("flipped", { under_way: "1", chance: "6.3" });
    press(X.play.mirror);
    await says("climb", { rounds: "1", chance: "47.3" });
    press(X.play.to_best);
    await says("best", { rounds: "3", chance: "96.1" });
    expect(screen.getByRole("button", { name: X.play.to_best })).toBeDisabled();
    press(X.play.measure);
    await says("found", { under_way: "3", box: "11", chance: "96.1" });
    // After a measurement a step starts anew.
    press(X.play.flip);
    await says("flipped", { under_way: "1", chance: "6.3" });
    press("Start again");
    await says("start", { chance: "6.3" });
  });

  it("says that more rounds spoil it, and that the chance comes back at a price", async () => {
    renderWithProviders(<GroverPage />);
    await scene();
    press(X.play.to_best);
    const round = () => {
      press(X.play.flip);
      press(X.play.mirror);
    };
    round();
    await says("past", { rounds: "4", chance: "58.2", best: "3", top: "96.1" });
    round();
    await says("spoiled", { rounds: "5", chance: "12.5", best: "3", top: "96.1" });
    for (let i = 0; i < 4; i += 1) round();
    await says("again", { rounds: "9", chance: "99.22", best: "3" });
  });

  it("says that no round helps where half of the boxes are full", async () => {
    renderWithProviders(<GroverPage />);
    await scene();
    setSlider(X.play.qubits, 2);
    setSlider(X.play.hits, 2);
    await says("useless", { rounds: "0", chance: "50.0", hits: "2", boxes: "4" });
    expect(screen.getByRole("button", { name: X.play.to_best })).toBeDisabled();
    // The full box was number 11: there are only four now.
    expect(sliderText(X.play.box)).toMatch(/^4/);
  });

  it("finds one box among a million after 804 rounds", async () => {
    renderWithProviders(<GroverPage />);
    await scene();
    setSlider(X.play.qubits, 20);
    await says("start", { chance: "0.00010" });
    press(X.play.to_best);
    await says("best", { rounds: "804", chance: "99.99998" });
    expect(screen.getByText("Drawn: 64 of 1,048,576 boxes")).toBeInTheDocument();
  });

  it("sets up the check cases, their rounds done", async () => {
    renderWithProviders(<GroverPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    await says("climb", { rounds: "1", chance: "78.1" });
    expect(sliderText(X.play.qubits)).toMatch(/^3/);
    act(() => fireEvent.click(buttons[5]));
    await says("spoiled", { rounds: "1,448", chance: "9.5", best: "804", top: "99.99998" });
  });

  it("previews the bars, no controls", async () => {
    renderWithProviders(<GroverPreview paused />);
    await scene();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

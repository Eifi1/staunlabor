/**
 * The page of the DNA copies against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the drawings, every equation explained;
 * one piece at the start; round by round to the light and to the end of the
 * starters; a million pieces; the check cases' "Set it up"; the strands while a
 * round runs; which strands are drawn; and the preview.
 *
 * Read for a reader who asked for reduced motion, so the clock stands until
 * Start is pressed.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { CopiesPage, CopiesPreview } from "./copies-page";
import { piecesAt } from "./copies-strands";
import { run } from "./simulate/copies";

const X = E.copies;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const said = (key: keyof typeof X.play.status, values: Record<string, string>) => fill(X.play.status[key], values);
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const tube = () => screen.findByRole("img", { name: X.view_tube });
const told = (text: string) => waitFor(() => expect(screen.getByText(text)).toBeInTheDocument());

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

describe("from one to billions", () => {
  it("draws the tube, the curve, the seven tubes and the readings, every equation explained, one piece at first", async () => {
    renderWithProviders(<CopiesPage />);
    await tube();
    for (const name of [X.view_curve, X.view_starts, X.view_dilution]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // Four in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    // A key no catalogue has would stand on the page as its own name.
    expect(document.body.textContent).not.toMatch(/experiments\.|\bcopies\.\w/);
    expect(sliderText(X.play.start)).toMatch(/^1\b/);
    await told(said("begin", { light: "34" }));
    expect(screen.getByText(X.scene.begin)).toBeInTheDocument();
    expect(screen.getByText(X.scene.dark)).toBeInTheDocument();
  });

  it("copies round by round until the tube shines and the starters are gone", async () => {
    renderWithProviders(<CopiesPage />);
    await tube();
    press(X.play.one);
    await told(said("dark", { n: "1", copies: "2", light: "34" }));
    // Two starters fewer of 3.6 million million, and still four copies, not 4.0.
    press(X.play.one);
    await told(said("dark", { n: "2", copies: "4", light: "34" }));
    for (let k = 0; k < 3; k++) press(X.play.ten);
    await told(said("dark", { n: "32", copies: "4.29 billion", light: "34" }));
    for (let k = 0; k < 2; k++) press(X.play.one);
    await told(said("lit", { n: "34", copies: "17.1 billion", light: "34" }));
    expect(screen.getByText(X.scene.lit)).toBeInTheDocument();
    for (let k = 0; k < 3; k++) press(X.play.ten);
    await told(said("spent", { n: "60", copies: "3.61 trillion" }));
    expect(screen.getByRole("button", { name: X.play.ten })).toBeDisabled();
    expect(sliderText(X.play.rounds)).toMatch(/^60\b/);
  });

  it("shines twenty rounds earlier with a million pieces at the start, later with worse copying", async () => {
    renderWithProviders(<CopiesPage />);
    await tube();
    setSlider(X.play.efficiency, "90");
    await told(said("begin", { light: "36" }));
    press(X.play.one);
    await told(said("dark", { n: "1", copies: "1.9", light: "36" }));
    setSlider(X.play.efficiency, "100");
    setSlider(X.play.start, "1000000");
    await told(said("dark", { n: "1", copies: "2 million", light: "14" }));
  });

  it("sets up the check cases: thirty rounds, and Svec's thinnest solution", async () => {
    renderWithProviders(<CopiesPage />);
    await tube();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    await told(said("dark", { n: "30", copies: "1.07 billion", light: "34" }));
    act(() => fireEvent.click(buttons[4]));
    await waitFor(() => expect(sliderText(X.play.efficiency)).toMatch(/^95\.1\b/));
    expect(sliderText(X.play.start)).toMatch(/^10\b/);
    expect(sliderText(X.play.rounds)).toMatch(/^32\b/);
  });

  it("parts the strands once the rounds run", async () => {
    renderWithProviders(<CopiesPage />);
    await tube();
    press("Start");
    await waitFor(() => expect(screen.getByText(fill(X.scene.heat, { n: "1" }))).toBeInTheDocument(), {
      timeout: 60_000,
    });
  }, 180_000);

  it("draws the whole family of one piece while it is small, then sixteen of it in its shares", () => {
    const perfect = { start: 1000, efficiency: 1 };
    const rounds = run(perfect, 60);
    const short = (n: number) => piecesAt(perfect, rounds, n).filter((p) => p.top[0] > 0 && p.bottom[1] < 1);
    const longer = (n: number) =>
      piecesAt(perfect, rounds, n).filter((p) => p.bottom[0] === 0 || p.top[1] === 1).length;
    for (const n of [1, 2, 3, 4]) {
      expect(piecesAt(perfect, rounds, n)).toHaveLength(2 ** n);
      expect(longer(n)).toBe(2 * n);
    }
    // 10 of 32 are five of sixteen; from the tenth round on, 20 of 1024, none is left to draw.
    expect(longer(5)).toBe(5);
    expect(short(10)).toHaveLength(16);
    // With half of the pieces copied there are still sixteen at most, and always one.
    const poor = { start: 1, efficiency: 0.5 };
    const slow = run(poor, 60);
    for (let n = 0; n <= 60; n++) {
      const drawn = piecesAt(poor, slow, n).length;
      expect(drawn >= 1 && drawn <= 16).toBe(true);
    }
  });

  it("previews the first rounds, no controls", async () => {
    renderWithProviders(<CopiesPreview paused />);
    expect(await tube()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

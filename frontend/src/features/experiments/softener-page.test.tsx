/**
 * The page of lime swapped for salt against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the
 * drawings, every equation explained; water until the beads are spent, brine through them and water again; too little salt; the
 * check cases' "Set it up"; and the preview.
 *
 * Read for a reader who asked for reduced motion, so a liquid turned to by its button is through at once.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { SoftenerPage, SoftenerPreview } from "./softener-page";

const X = E.softener;
const S = X.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent)
    .join(" ");
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
/** Types `value` into a slider's number; the field's name carries the unit. */
const typeIn = (name: string, unit: string, value: string) => {
  const box = screen.getByRole("textbox", { name: `${name} (${unit})` });
  act(() => fireEvent.change(box, { target: { value } }));
  act(() => fireEvent.blur(box));
};
const scene = () => screen.findByRole("img", { name: X.view_column });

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

describe("lime swapped for salt", () => {
  it("draws the beads and both charts, every equation explained, waiting at its start", async () => {
    renderWithProviders(<SoftenerPage />);
    await scene();
    for (const label of [X.view_chart, X.view_trick]) expect(screen.getByLabelText(label)).toBeInTheDocument();
    // Four in the model, one in how it is computed, five check cases.
    expect(legends()).toHaveLength(10);
    expect(status()).toContain(fill(S.start, { hard: "30", held: "0" }));
  });

  it("softens until the beads are full, and lets the hardness through then", async () => {
    renderWithProviders(<SoftenerPage />);
    await scene();
    typeIn(X.play.passed_water, "L", "125");
    expect(status()).toContain(fill(S.soft, { amount: "125", out: "0.0", hard: "30", held: "75" }));
    typeIn(X.play.passed_water, "L", "250");
    expect(status()).toContain(fill(S.spent, { amount: "250", held: "100" }));
  });

  it("frees full beads with salt, and turns back to water with what is left on them", async () => {
    renderWithProviders(<SoftenerPage />);
    await scene();
    typeIn(X.play.passed_water, "L", "250");
    press(X.play.to_brine);
    expect(status()).toContain(`${fill(S.brine, { amount: "100", held: "9" })} ${S.brine_done}`);
    press(X.play.to_water);
    typeIn(X.play.passed_water, "L", "0");
    expect(status()).toContain(fill(S.start, { hard: "30", held: "9" }));
  });

  it("says that the first water comes out hard after too little salt", async () => {
    renderWithProviders(<SoftenerPage />);
    await scene();
    typeIn(X.play.salt, "g", "20");
    typeIn(X.play.passed_water, "L", "250");
    press(X.play.to_brine);
    press(X.play.to_water);
    typeIn(X.play.passed_water, "L", "0");
    expect(status()).toContain(fill(S.start_spent, { held: "66" }));
  });

  it("sets up the water and the brine of its check cases", async () => {
    renderWithProviders(<SoftenerPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(5);
    act(() => fireEvent.click(buttons[4]));
    expect(status()).toContain(fill(S.brine, { amount: "100", held: "9" }));
    act(() => fireEvent.click(buttons[0]));
    expect(status()).toContain(fill(S.soft, { amount: "125", out: "0.0", hard: "30", held: "75" }));
  });

  it("previews the beads, no controls", async () => {
    renderWithProviders(<SoftenerPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

/**
 * The page of the missing piece against the engine's defaults (`src/test/experiments.ts`): the drawings, every equation
 * explained; the note that fits, one that does not, two that fit alike, a hole with nothing heard round it; silence and the guess
 * in the hole; notes drawn by lot; the sound off until asked; the check cases' "Set it up"; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { MissingpiecePage, MissingpiecePreview } from "./missingpiece-page";

const M = E.missingpiece;
const P = M.play;
const S = P.status;
const fill = (text: string, values: Record<string, string>) =>
  Object.entries(values).reduce((line, [key, value]) => line.replaceAll(`{{${key}}}`, value), text);
const says = (...parts: string[]) =>
  waitFor(() => expect(screen.getAllByRole("status").map((element) => element.textContent)).toContain(parts.join(" ")));
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const scene = () => screen.findByRole("img", { name: M.view_tune });

// Reduced motion: the mark stands still until a test starts it.
beforeEach(() => {
  mockExperiments();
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

describe("the missing piece one hears anyway", () => {
  it("draws the tune and the trick, every equation explained, and guesses the missing note", async () => {
    renderWithProviders(<MissingpiecePage />);
    await scene();
    expect(await screen.findByRole("img", { name: M.view_trick })).toBeInTheDocument();
    // Four in the model, one in how it is computed, six check cases.
    await waitFor(() => expect(legends()).toHaveLength(11));
    await says(S.noise, fill(S.right, { guess: "E", best: "39.2" }));
    expect(screen.getByTestId("noise")).toBeInTheDocument();
    expect(screen.getByText(P.spare_tile)).toBeInTheDocument();
    expect(screen.getByRole("switch")).not.toBeChecked();
  });

  it("knows less with fewer neighbours, and says when none is heard", async () => {
    renderWithProviders(<MissingpiecePage />);
    await scene();
    setSlider(P.before, "0");
    setSlider(P.after, "0");
    await says(S.noise, S.alone, fill(S.wrong, { guess: "G♯", best: "6.7", note: "E", share: "5.5", place: "9" }));
  });

  it("gives the hole away in silence, and puts its guess in, right or wrong", async () => {
    renderWithProviders(<MissingpiecePage />);
    await scene();
    pick(P.fillings.silence);
    await says(S.silence, fill(S.right, { guess: "E", best: "39.2" }));
    expect(screen.getByText(P.over_tile)).toBeInTheDocument();
    expect(screen.queryByText(P.spare_tile)).not.toBeInTheDocument();
    pick(P.tunes.scale);
    setSlider(P.cut, "4");
    pick(P.fillings.guess);
    const wrong = fill(S.wrong, { guess: "G", best: "34.7", note: "F", share: "19.9", place: "3" });
    await says(fill(S.guess, { guess: "G" }), wrong);
    expect(screen.getByTestId("guess")).toBeInTheDocument();
    expect(screen.queryByText(P.spare_tile)).not.toBeInTheDocument();
    expect(screen.queryByText(P.over_tile)).not.toBeInTheDocument();
  });

  it("says that two notes fit alike", async () => {
    renderWithProviders(<MissingpiecePage />);
    await scene();
    pick(P.tunes.twinkle);
    setSlider(P.cut, "13");
    setSlider(P.before, "3");
    await says(S.noise, fill(S.close, { guess: "C", note: "D", best: "34.2" }));
  });

  it("goes on to the next hole and keeps all notes heard, and the hole inside a shorter tune", async () => {
    renderWithProviders(<MissingpiecePage />);
    await scene();
    press(P.next);
    await says(S.noise, fill(S.right, { guess: "D", best: "35.6" }));
    expect(sliderText(P.cut)).toMatch(/^8\b/);
    expect(sliderText(P.before)).toMatch(/^7\b/);
    pick(P.tunes.pair);
    expect(sliderText(P.cut)).toMatch(/^3\b/);
    expect(screen.getByRole("slider", { name: P.after })).toBeDisabled();
    press(P.next);
    expect(sliderText(P.cut)).toMatch(/^1\b/);
  });

  it("sets up the check cases", async () => {
    renderWithProviders(<MissingpiecePage />);
    await scene();
    pick(P.fillings.guess);
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    await says(S.noise, fill(S.wrong, { guess: "E", best: "34.5", note: "A", share: "0.2", place: "11" }));
    expect(screen.getByRole("radio", { name: P.tunes.dice })).toBeChecked();
    act(() => fireEvent.click(buttons[4]));
    await says(S.silence, fill(S.right, { guess: "E", best: "39.2" }));
  });

  it("previews the tune, no controls", async () => {
    renderWithProviders(<MissingpiecePreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

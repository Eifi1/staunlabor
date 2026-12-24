/**
 * The page of the one tone made of many against a mocked engine whose answer is
 * the real engine's (`src/test/experiments.ts`): the wave with its partials and
 * the trick, every equation explained; the partials let in one by one; the
 * fundamental taken away and the note that stays; the phases that change the
 * swing and not the strength; a mix of the reader's own; the check cases' "Set
 * it up"; no sound in the test's browser; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { TimbrePage, TimbrePreview } from "./timbre-page";
import { useTried } from "./tried";

const M = E.timbre;
const S = M.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const status = () => screen.getAllByRole("status").map((element) => element.textContent);
const says = (line: string, values: Record<string, string> = {}) =>
  waitFor(() => expect(status()).toContain(fill(line, values)));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const wave = () => screen.findByRole("group", { name: M.view_mix });
/** The page's figure under this label, its value with its unit. */
const tile = (label: string) => screen.getByText(label).closest(".\\@container")?.textContent;

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
  // Reduced motion: a press lets one partial in, and no frame has to be waited for.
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

describe("one tone made of many", () => {
  it("draws the wave and the trick, every equation explained, and starts with a pure tone", async () => {
    renderWithProviders(<TimbrePage />);
    expect(await wave()).toBeInTheDocument();
    expect(screen.getByRole("img", { name: M.view_trick })).toBeInTheDocument();
    // Five in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    await says(S.single, { hz: "220" });
    expect(screen.getByText("4.55 ms")).toBeInTheDocument();
    for (const n of ["1.71", "2.93", "1.50"]) expect(screen.getByText(fill(M.trick.peak, { n }))).toBeInTheDocument();
  });

  it("lets the partials in one by one, the odd ones alone, and the note stays", async () => {
    renderWithProviders(<TimbrePage />);
    await wave();
    const add = screen.getByRole("button", { name: M.play.add });
    act(() => fireEvent.click(add));
    await says(S.tone, { parts: "2", hz: "220" });
    expect(sliderText(M.play.highest)).toContain("3");
    for (let i = 0; i < 3; i++) act(() => fireEvent.click(add));
    await says(S.tone, { parts: "5", hz: "220" });
    act(() => fireEvent.click(add));
    await says(S.single, { hz: "220" });
  });

  it("keeps the note without its fundamental, and falls silent without any partial", async () => {
    renderWithProviders(<TimbrePage />);
    await wave();
    pick(M.play.recipe_sawtooth);
    await says(S.tone, { parts: "10", hz: "220" });
    pick(M.play.first_without);
    await says(S.missing, { hz: "220" });
    expect(screen.getByText("4.55 ms")).toBeInTheDocument();
    setSlider(M.play.highest, "1");
    await says(S.silent);
    expect(screen.queryByText("4.55 ms")).not.toBeInTheDocument();
  });

  it("changes the swing with the phases, not the strength", async () => {
    renderWithProviders(<TimbrePage />);
    await wave();
    pick(M.play.recipe_sawtooth);
    await waitFor(() => expect(tile(M.play.peak)).toContain("1.71"));
    expect(tile(M.play.rms)).toContain("0.88");
    pick(M.play.phase_crest);
    await waitFor(() => expect(tile(M.play.peak)).toContain("2.93"));
    expect(tile(M.play.rms)).toContain("0.88");
  });

  it("calls a changed mix the reader's own, and even partials alone an octave higher", async () => {
    renderWithProviders(<TimbrePage />);
    await wave();
    setSlider(fill(M.play.level, { n: "2" }), "0.5");
    await waitFor(() => expect(screen.getByRole("radiogroup", { name: M.play.recipe_own })).toBeInTheDocument());
    await says(S.tone, { parts: "2", hz: "220" });
    pick("4");
    setSlider(fill(M.play.level, { n: "4" }), "0.5");
    pick("3");
    setSlider(fill(M.play.level, { n: "3" }), "0");
    pick("1");
    setSlider(fill(M.play.level, { n: "1" }), "0");
    await says(S.higher, { hz: "440", f: "220" });
  });

  it("sets up the tone of 100 Hz without its fundamental, and has no sound where the browser has none", async () => {
    renderWithProviders(<TimbrePage />);
    await wave();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    await says(S.missing, { hz: "100" });
    expect(sliderText(M.play.pitch)).toContain("100");
    expect(sliderText(M.play.highest)).toContain("5");
    expect(screen.getByRole("switch", { name: E.play.sound })).toBeDisabled();
  });

  it("previews the wave alone with all its partials, no controls", async () => {
    renderWithProviders(<TimbrePreview paused />);
    expect(await screen.findByRole("img", { name: M.view_mix })).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

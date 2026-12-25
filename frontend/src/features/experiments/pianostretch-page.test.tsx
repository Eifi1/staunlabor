/**
 * The page of the piano whose octaves are too wide against a mocked engine whose
 * defaults are the real engine's (`src/test/experiments.ts`): the pairs of
 * partials, the keyboard and the trick, every equation explained; the octave
 * tuned by the numbers, by a pair, as by ear and by hand; strings without
 * stiffness; the check cases' "Set it up"; no sound in the test's browser; and
 * the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { PianostretchPage, PianostretchPreview } from "./pianostretch-page";
import { useTried } from "./tried";

const M = E.pianostretch;
const S = M.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const status = () => screen.getAllByRole("status").map((element) => element.textContent);
const says = (line: string, values: Record<string, string> = {}) =>
  waitFor(() => expect(status()).toContain(fill(line, values)));
const view = () => screen.findByRole("img", { name: M.view_octave });
const press = (element: HTMLElement) => act(() => fireEvent.click(element));
const choose = (name: string) => press(screen.getByRole("radio", { name }));
/** The page's figure under this label, its value with its unit. */
const tile = (label: string) => screen.getByText(label).closest(".\\@container")?.textContent;

const BY_NUMBERS = { slow: "2:1", slowly: "0.9", fast: "10:5", quickly: "40" };
const AS_BY_EAR = { slow: "2:1", slowly: "0.4", fast: "10:5", quickly: "33" };

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

describe("the piano whose octaves are too wide", () => {
  it("draws the pairs, the keyboard and the trick, every equation explained, and starts by the numbers", async () => {
    renderWithProviders(<PianostretchPage />);
    expect(await view()).toBeInTheDocument();
    expect(screen.getByRole("img", { name: M.view_keyboard })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: M.view_partials })).toBeInTheDocument();
    // Four in the model, three in how it is computed, five check cases.
    expect(legends()).toHaveLength(12);
    await says(S.none, BY_NUMBERS);
    expect(tile(M.play.upper)).toContain("880.0");
    expect(tile(M.play.second_partial)).toContain("880.9");
  });

  it("widens the octave as if by ear and goes back to the numbers", async () => {
    renderWithProviders(<PianostretchPage />);
    await view();
    press(screen.getByRole("button", { name: M.play.tune }));
    await says(S.none, AS_BY_EAR);
    expect(sliderText(M.play.stretch)).toContain("2.7");
    press(screen.getByRole("button", { name: M.play.untune }));
    await says(S.none, BY_NUMBERS);
  });

  it("quiets one pair at a time, and all of them only on strings without stiffness", async () => {
    renderWithProviders(<PianostretchPage />);
    await view();
    choose(M.play.rule_first);
    await says(S.some, { quiet: "2:1", fast: "10:5", quickly: "35" });
    choose(M.play.rule_second);
    await says(S.some, { quiet: "4:2", fast: "10:5", quickly: "30" });
    choose(M.play.strings_ideal);
    await says(S.all);
  });

  it("keeps the rule for another key, and leaves it when the slider sets the width", async () => {
    renderWithProviders(<PianostretchPage />);
    await view();
    choose(M.play.rule_tuner);
    setSlider(M.play.key, "1");
    await waitFor(() => expect(sliderText(M.play.stretch)).toContain("7.4"));
    expect(screen.getByRole("radio", { name: M.play.rule_tuner })).toBeChecked();
    setSlider(M.play.stretch, "20");
    await waitFor(() => expect(sliderText(M.play.stretch)).toContain("20"));
    expect(screen.getByRole("radio", { name: M.play.rule_tuner })).not.toBeChecked();
  });

  it("sets up the two strings of 220 and 442 Hz and the upright's lowest A", async () => {
    renderWithProviders(<PianostretchPage />);
    await view();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(5);
    press(buttons[1]);
    await waitFor(() => expect(tile(M.play.upper)).toContain("442.0"));
    await says(S.none, { slow: "2:1", slowly: "2.0", fast: "10:5", quickly: "10" });
    press(buttons[2]);
    await waitFor(() => expect(sliderText(M.play.stretch)).toContain("19.3"));
    expect(screen.getByRole("radio", { name: M.play.strings_upright })).toBeChecked();
  });

  it("has no sound where the browser has none", async () => {
    renderWithProviders(<PianostretchPage />);
    await view();
    expect(screen.getByRole("switch", { name: E.play.sound })).toBeDisabled();
  });

  it("previews the pairs alone, no controls", async () => {
    renderWithProviders(<PianostretchPreview paused />);
    expect(await view()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

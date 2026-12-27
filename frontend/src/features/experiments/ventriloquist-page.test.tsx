/**
 * The ventriloquist's page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the
 * drawings, every equation explained; a clear picture, one as blurred as the ear and thick fog; the words, all at once, and
 * another speech; the check cases' "Set it up"; the preview.
 *
 * Read for a reader who asked for reduced motion, for whom all the words are out at once, so no frame has to be waited for.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { MOST_WORDS, tally, words } from "./simulate/ventriloquist";
import { VentriloquistPage, VentriloquistPreview } from "./ventriloquist-page";

const X = E.ventriloquist;
const P = X.play;
const START = { eye_deg: 2.14, ear_deg: 9.2, apart_deg: 8 };
/** Found as the library reads a text: its hard spaces as plain ones. */
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values)
    .reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line)
    .replace(/\u00a0/g, " ");
const says = (kind: keyof typeof P.status, heard: string, apart = "8.0") => fill(P.status[kind], { heard, apart });
const counted = (seed: number) => {
  const { heard, ear } = tally(START, words(START, seed, MOST_WORDS));
  return fill(P.counted, { said: String(MOST_WORDS), heard: String(heard), ear: String(ear) });
};
const scene = () => screen.findByRole("img", { name: X.view_stage });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));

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

describe("the puppet that speaks", () => {
  it("draws the stage and the trick's curve, explains every equation, and waits for the first word", async () => {
    renderWithProviders(<VentriloquistPage />);
    await scene();
    expect(screen.getByRole("img", { name: X.view_trick })).toBeInTheDocument();
    // Three in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(10);
    expect(screen.getByText(says("eye", "7.6"))).toBeInTheDocument();
    expect(screen.getByText(P.silent)).toBeInTheDocument();
  });

  it("hears the voice midway once the picture is as blurred as the ear, and with the ventriloquist in fog", async () => {
    renderWithProviders(<VentriloquistPage />);
    await scene();
    press(P.equal);
    expect(screen.getByText(says("middle", "4.0"))).toBeInTheDocument();
    press(P.fog);
    expect(screen.getByText(says("ear", "0.7"))).toBeInTheDocument();
    press(P.clear);
    expect(screen.getByText(says("eye", "7.6"))).toBeInTheDocument();
  });

  it("follows the distance between the two mouths", async () => {
    renderWithProviders(<VentriloquistPage />);
    await scene();
    setSlider(P.apart, 15);
    expect(screen.getByText(says("eye", "14.2", "15.0"))).toBeInTheDocument();
  });

  it("says its sixty words and counts them, then another speech with other luck", async () => {
    renderWithProviders(<VentriloquistPage />);
    await scene();
    press(PLAY.start);
    expect(screen.getByText(counted(3))).toBeInTheDocument();
    press(PLAY.restart);
    expect(screen.getByText(counted(4))).toBeInTheDocument();
  });

  it("sets up the last example, eye and ear swapped", async () => {
    renderWithProviders(<VentriloquistPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[5]));
    expect(await screen.findByText(says("ear", "0.4"))).toBeInTheDocument();
    expect(sliderText(P.ear)).toMatch(/^2\.14\b/);
  });

  it("previews the puppet talking, no controls", async () => {
    renderWithProviders(<VentriloquistPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

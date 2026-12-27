/**
 * The hearing page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the drawings, every
 * equation explained; the tone at the bottom, at the top and where nobody hears it; women's ears; the climb; the sound's
 * switch, off; the check cases' "Set it up"; the preview.
 *
 * Read for a reader who asked for reduced motion, for whom the tone is at the top at once, so no frame has to be waited for.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { formatNumber } from "@/shared/lib/format";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { HearingagePage, HearingagePreview } from "./hearingage-page";

const X = E.hearingage;
const P = X.play;
/** Found as the library reads a text: its hard spaces as plain ones. */
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values)
    .reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line)
    .replace(/\u00a0/g, " ");
const says = (kind: keyof typeof P.status, hz: number, rest: Record<string, string> = {}) =>
  fill(P.status[kind], { hz: formatNumber(hz, 0, "en"), level: "60", ...rest });
const scene = () => screen.findByRole("img", { name: X.view });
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

describe("the tone only the young hear", () => {
  it("draws the six and the trick's curves, explains every equation, and all six hear the tone at first", async () => {
    renderWithProviders(<HearingagePage />);
    await scene();
    expect(screen.getByRole("img", { name: X.view_trick })).toBeInTheDocument();
    // Three in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(10);
    expect(screen.getByText(says("all", 1000))).toBeInTheDocument();
  });

  it("brings the tone to the top, where two of six still hear it, and back to the bottom", async () => {
    renderWithProviders(<HearingagePage />);
    await scene();
    press(PLAY.start);
    expect(screen.getByText(says("some", 16000, { age: "32", heard: "2" }))).toBeInTheDocument();
    press(PLAY.restart);
    expect(screen.getByText(says("all", 1000))).toBeInTheDocument();
  });

  it("says so where not even the young hear it", async () => {
    renderWithProviders(<HearingagePage />);
    await scene();
    press(PLAY.start);
    setSlider(P.level, 40);
    expect(screen.getByText(says("none", 16000, { level: "40" }))).toBeInTheDocument();
    expect(screen.getByText(P.last_none)).toBeInTheDocument();
  });

  it("keeps the sound off, and without Web Audio its switch out of reach", async () => {
    renderWithProviders(<HearingagePage />);
    await scene();
    const sound = screen.getByRole("switch", { name: E.play.sound });
    expect(sound).not.toBeChecked();
    expect(sound).toBeDisabled();
  });

  it("sets up the example with women's ears", async () => {
    renderWithProviders(<HearingagePage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    expect(await screen.findByText(says("some", 8000, { level: "40", age: "63", heard: "5" }))).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: P.women })).toBeChecked();
  });

  it("previews the climbing tone, no controls", async () => {
    renderWithProviders(<HearingagePreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

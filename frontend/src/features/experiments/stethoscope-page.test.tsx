/**
 * The stethoscope's page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the drawings, every
 * equation explained; what arrives through the tube and through open air; the bell pressed; a pitch whose wave is no longer long
 * against the tube; the check cases' "Set it up"; the preview.
 *
 * Read for a reader who asked for reduced motion: nothing swings until the start is pressed, so no frame has to be waited for.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { formatNumber } from "@/shared/lib/format";
import { E, legends, mockExperiments } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { figures, type Listening } from "./simulate/stethoscope";
import { StethoscopePage, StethoscopePreview } from "./stethoscope-page";

const X = E.stethoscope;
const P = X.play;
const START: Listening = { hz: 50, tension_n_m: 10, length_cm: 60, bell_mm: 30 };
/** The status line of a setting, as the library reads a text: its hard spaces as plain ones. */
const says = (kind: keyof typeof P.status, change: Partial<Listening> = {}) => {
  const s = { ...START, ...change };
  const shown = figures(s);
  const values: Record<string, string> = {
    tube: formatNumber(shown.ear_db, 1, "en"),
    open: formatNumber(shown.open_db, 1, "en"),
    lead: formatNumber(shown.lead_db, 0, "en"),
    share: formatNumber(s.length_cm / shown.wave_m, 0, "en"),
  };
  return Object.entries(values)
    .reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), P.status[kind] as string)
    .replace(/\u00a0/g, " ");
};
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

describe("the heart in a tube", () => {
  it("draws the two ways and both charts, explains every equation, and the tube brings far more", async () => {
    renderWithProviders(<StethoscopePage />);
    await scene();
    expect(screen.getByRole("img", { name: X.view_pitch })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_trick })).toBeInTheDocument();
    // Three in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    expect(screen.getByText(says("alike"))).toBeInTheDocument();
  });

  it("lets less through with the bell pressed, and as much as before when it is loose again", async () => {
    renderWithProviders(<StethoscopePage />);
    await scene();
    press(P.pressed);
    expect(screen.getByText(says("alike", { tension_n_m: 200 }))).toBeInTheDocument();
    press(P.loose);
    expect(screen.getByText(says("alike"))).toBeInTheDocument();
  });

  it("says that the pressure is no longer the same all along the tube at a quarter wave's pitch", async () => {
    renderWithProviders(<StethoscopePage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[4]));
    expect(await screen.findByText(says("waves", { hz: 143 }))).toBeInTheDocument();
  });

  it("previews the two ways, no controls", async () => {
    renderWithProviders(<StethoscopePreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

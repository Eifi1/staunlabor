/**
 * The page of the glass sung at against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the
 * drawings, every equation explained; silence and no word of the outcome; the voice that is not enough, the loudspeaker that is,
 * one per cent beside the note, the thin glass; a slider's end; the check cases' "Set it up"; the preview.
 *
 * Read for a reader who asked for reduced motion, for whom the tone is over at once, so no frame has to be waited for.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { GlassbreakPage, GlassbreakPreview } from "./glassbreak-page";

const X = E.glassbreak;
const P = X.play;
/** Found as the library reads a text: its hard spaces as plain ones. */
const plain = (text: string) => text.replace(/\u00a0/g, " ");
const fill = (line: string, values: Record<string, string>) =>
  plain(Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line));
const holds = (needed: string) => fill(P.status.holds, { needed });
const breaks = (time: string, swing: string) => fill(P.status.breaks, { time, swing });
const scene = () => screen.findByRole("img", { name: X.view_glass });
const go = () => act(() => fireEvent.click(screen.getByRole("button", { name: PLAY.start })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));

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

describe("the glass sung at", () => {
  it("draws glass, stress and level, every equation explained, and says nothing of the outcome", async () => {
    renderWithProviders(<GlassbreakPage />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_stress })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_need })).toBeInTheDocument();
    // Five in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    expect(screen.getByText(plain(P.status.guess))).toBeInTheDocument();
  });

  it("holds against the voice and breaks before the loudspeaker", async () => {
    renderWithProviders(<GlassbreakPage />);
    await scene();
    go();
    expect(await screen.findByText(holds("124.8"))).toBeInTheDocument();
    pick(P.kinds.speaker);
    expect(await screen.findByText(plain(P.status.guess))).toBeInTheDocument();
    go();
    expect(await screen.findByText(breaks("5.4", "1.9"))).toBeInTheDocument();
  });

  it("holds one per cent beside the note, and a thin, scratched glass breaks before the voice", async () => {
    renderWithProviders(<GlassbreakPage />);
    await scene();
    pick(P.kinds.beside);
    go();
    expect(await screen.findByText(holds("154.6"))).toBeInTheDocument();
    pick(P.kinds.thin);
    go();
    expect(await screen.findByText(breaks("8.4", "1.5"))).toBeInTheDocument();
  });

  it("holds against the voice however deep the scratch, while the wall is thick", async () => {
    renderWithProviders(<GlassbreakPage />);
    await scene();
    setSlider(P.scratch, "100");
    go();
    expect(await screen.findByText(holds("116.5"))).toBeInTheDocument();
  });

  it("sets up the loudspeaker of the last example", async () => {
    renderWithProviders(<GlassbreakPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[5]));
    expect(await screen.findByText(breaks("5.4", "1.9"))).toBeInTheDocument();
    await waitFor(() => expect(sliderText(P.level)).toMatch(/^125\b/));
  });

  it("previews the glass, no controls", async () => {
    renderWithProviders(<GlassbreakPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

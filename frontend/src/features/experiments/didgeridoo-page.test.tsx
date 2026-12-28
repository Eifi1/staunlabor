/**
 * The page `didgeridoo` against a mocked engine whose defaults are the real engine's (`src/test/experiments.ts`): the drawings, every
 * equation explained; the four buttons and what they do to the breath and the colour; the sliders behind their tabs; the clock that
 * begins anew with another breath; a check case's "Set it up"; the switch without Web Audio; the preview.
 *
 * Read for a reader who asked for reduced motion: the page waits at the first blow.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { DidgeridooPage, DidgeridooPreview } from "./didgeridoo-page";

const X = E.didgeridoo;
const P = X.play;
const S = P.status;
/** Found as the library reads a text: its hard spaces as plain ones. */
const fill = (line: string, values: Record<string, string> = {}) =>
  Object.entries(values)
    .reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line)
    .replace(/\u00a0/g, " ");
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const choose = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const player = () => screen.findByRole("img", { name: X.view_player });
/** The page's own line: the kit has status regions of its own. */
const status = () => screen.getAllByRole("status").find((element) => element.matches("p.text-primary"));
const CLEAR = fill(S.clear, { peak: "1,500", rise: "8.2" });
const says = (...lines: string[]) => expect(status()).toHaveTextContent(lines.join(" "));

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
  vi.restoreAllMocks();
});

describe("one pipe, one tone, a hundred colours", () => {
  it("draws the player, the breath and the mouth, explains every equation, and holds the tone", async () => {
    renderWithProviders(<DidgeridooPage />);
    const drawing = await player();
    expect(screen.getByRole("img", { name: X.view_breath })).toBeInTheDocument();
    // In the folded background: no accessible role there.
    expect(screen.getByLabelText(X.view_mouth)).toBeInTheDocument();
    // Three in the background, three in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    says(S.steady, CLEAR);
    expect(drawing).toHaveTextContent(X.scene.phase.blow);
  });

  it("loses the colour with the tongue down, and keeps the breath", async () => {
    renderWithProviders(<DidgeridooPage />);
    await player();
    press(P.pictures.tongue_down);
    says(S.steady, fill(S.faint, { peak: "1,440", rise: "3.6" }));
    expect(sliderText(P.sliders.passage_mm)).toMatch(/^20\b/);
    press(P.pictures.tongue_up);
    says(S.steady, CLEAR);
  });

  it("breaks off when the sniff is slow, and runs dry when the blow is long", async () => {
    renderWithProviders(<DidgeridooPage />);
    await player();
    press(P.pictures.slow_sniff);
    says(fill(S.gap, { gap: "0.20" }), CLEAR);
    // Cheeks full enough for the whole sniff close the gap.
    setSlider(P.sliders.cheeks_ml, 100);
    says(S.steady);
    press(P.pictures.long_blow);
    says(fill(S.drains, { time: "29", short: "381" }), CLEAR);
  });

  it("tells a blow that is almost made good in minutes, and holds the next shorter one", async () => {
    renderWithProviders(<DidgeridooPage />);
    await player();
    setSlider(P.sliders.blow_s, 2.1);
    says(fill(S.drains_slowly, { minutes: "146" }), CLEAR);
    setSlider(P.sliders.blow_s, 2);
    says(S.steady, CLEAR);
  });

  it("says both when the cheeks and the lungs run empty", async () => {
    renderWithProviders(<DidgeridooPage />);
    await player();
    setSlider(P.sliders.sniff_s, 0.1);
    setSlider(P.sliders.blow_s, 6);
    setSlider(P.sliders.cheeks_ml, 10);
    says(fill(S.gap_drains, { gap: "0.05", time: "17" }));
  });

  it("shows each part's sliders behind its tab", async () => {
    renderWithProviders(<DidgeridooPage />);
    await player();
    expect(screen.queryByRole("slider", { name: P.sliders.length_m })).not.toBeInTheDocument();
    choose(P.parts.pipe);
    setSlider(P.sliders.bell_mm, 40);
    expect(screen.queryByRole("slider", { name: P.sliders.sniff_s })).not.toBeInTheDocument();
    choose(P.parts.mouth);
    expect(sliderText(P.sliders.formant_hz)).toMatch(/^1,?500\b/);
  });

  it("sets up the example with the largest flow", async () => {
    renderWithProviders(<DidgeridooPage />);
    await player();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[4]));
    await waitFor(() => expect(sliderText(P.sliders.flow_l_s)).toMatch(/^0\.30\b/));
  });

  it("greys the sound out where the browser has none", async () => {
    renderWithProviders(<DidgeridooPage />);
    await player();
    expect(screen.getByRole("switch", { name: E.play.sound })).toBeDisabled();
  });

  it("previews the player, no controls", async () => {
    renderWithProviders(<DidgeridooPreview paused />);
    expect(await player()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

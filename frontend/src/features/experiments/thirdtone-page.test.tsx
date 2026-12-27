/**
 * The third tone's page against the engine's defaults (`src/test/experiments.ts`): the drawings, every equation explained; the pure
 * third's tone, which fits, and the piano's, which does not; no third tone through a straight line; the other bend and its octave;
 * beats, unison and a tone too faint; the gliding flute on faked frames; the check cases' "Set it up"; no sound in the test's
 * browser; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { ThirdtonePage, ThirdtonePreview } from "./thirdtone-page";
import { useTried } from "./tried";

const X = E.thirdtone;
const P = X.play;
const S = P.status;
const fill = (line: string, values: Record<string, string> = {}) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const lines = () => screen.getAllByRole("status").map((element) => element.textContent);
const says = (line: string, values?: Record<string, string>) =>
  waitFor(() => expect(lines()).toContain(fill(line, values)));
const scene = () => screen.findByRole("img", { name: X.view.scene });
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const type = (label: string, unit: string, value: string) => {
  const field = screen.getByRole("textbox", { name: `${label} (${unit})` });
  fireEvent.change(field, { target: { value } });
  fireEvent.blur(field);
};
const third = () => screen.getByTestId("third").textContent;

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("the third tone", () => {
  it("draws the flutes, the levels and the three lines, every equation explained, a pure third at first", async () => {
    renderWithProviders(<ThirdtonePage />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.chart.view })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view.bends })).toBeInTheDocument();
    // Four in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    await says(`${S.heard} ${S.fits}`, { hz: "220", below: "36" });
    expect(third()).toContain("220");
  });

  it("puts the piano's third out of tune, and gives no third tone through a straight line", async () => {
    renderWithProviders(<ThirdtonePage />);
    await scene();
    pick(P.interval_piano);
    await says(S.heard, { hz: "229", below: "36" });
    pick(P.bend_straight);
    await says(S.straight);
    expect(third()).toContain("–");
  });

  it("tells the other bend, its octave and its lowest tones apart", async () => {
    renderWithProviders(<ThirdtonePage />);
    await scene();
    pick(P.bend_both_sides);
    await says(S.heard, { hz: "660", below: "66" });
    type(P.second, "Hz", "1760");
    await says(S.vanishes);
    type(P.second, "Hz", "1740");
    await says(S.low, { hz: "20" });
  });

  it("tells unison, beats and a tone too faint to hear", async () => {
    renderWithProviders(<ThirdtonePage />);
    await scene();
    type(P.second, "Hz", "880");
    await says(S.unison);
    type(P.second, "Hz", "890");
    await says(S.slow, { apart: "10" });
    pick(P.interval_fifth);
    type(P.level, "dB", "58");
    await says(S.quiet, { hz: "440", from: "58.2" });
  });

  it("lets the second flute glide up and stop at the octave", { timeout: 60_000 }, async () => {
    renderWithProviders(<ThirdtonePage />);
    await scene();
    type(P.second, "Hz", "1750");
    vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance"] });
    act(() => fireEvent.click(screen.getByRole("button", { name: "Start" })));
    for (let i = 0; i < 30; i += 1) act(() => vi.advanceTimersByTime(16));
    vi.useRealTimers();
    await says(`${S.heard} ${S.fits}`, { hz: "880", below: "36" });
    expect(screen.getByRole("button", { name: "Start" })).toBeInTheDocument();
  });

  it("sets up the check cases, and has no sound where the browser has none", async () => {
    renderWithProviders(<ThirdtonePage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[2]));
    await says(S.heard, { hz: "800", below: "66" });
    act(() => fireEvent.click(buttons[3]));
    await says(`${S.heard} ${S.fits}`, { hz: "220", below: "57" });
    expect(screen.getByRole("switch", { name: E.play.sound })).toBeDisabled();
  });

  it("previews the flutes alone, no controls", async () => {
    renderWithProviders(<ThirdtonePreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

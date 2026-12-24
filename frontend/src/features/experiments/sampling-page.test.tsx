/**
 * The page of how often one must listen against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; the whistle coming back lower, a tone that
 * comes back as itself, the edge, the silence at the sampling rate itself, the filter; fewer bits; the climb; the
 * check cases' "Set it up"; the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { SamplingPage, SamplingPreview } from "./sampling-page";

const X = E.sampling;
const S = X.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent)
    .join(" ");
/** Types `value` into a slider's number. */
const typeIn = (name: string, unit: string, value: string) => {
  const box = screen.getByRole("textbox", { name: `${name} (${unit})` });
  act(() => fireEvent.change(box, { target: { value } }));
  act(() => fireEvent.blur(box));
};
const scene = () => screen.findByRole("img", { name: X.view_scene });
const whistle = `${fill(S.alias, { tone: "7,000", back: "1,000" })} ${fill(S.rounding, { db: "96" })}`;

beforeEach(() => {
  mockExperiments();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("how often one must listen", () => {
  it("draws the tone, the fold and the three alike, every equation explained, and has the whistle back lower", async () => {
    renderWithProviders(<SamplingPage />);
    await scene();
    for (const name of [X.view_chart, X.view_trick]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Four in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    expect(status()).toContain(whistle);
    expect(status()).not.toContain(S.quarter);
    expect(screen.getByText(/32,767 · 23,170 · 0 · -23,171/)).toBeInTheDocument();
    // There is no sound in jsdom, so nothing can be heard.
    expect(screen.getByRole("switch", { name: E.play.sound })).toBeDisabled();
    expect(screen.getByRole("button", { name: X.play.hear_back })).toBeDisabled();
  });

  it("brings a tone back as itself once it is measured more than twice a cycle", async () => {
    renderWithProviders(<SamplingPage />);
    await scene();
    typeIn(X.play.rate, "/s", "44100");
    expect(status()).toContain(fill(S.same, { tone: "7,000", back: "7,000" }));
  });

  it("tells the edge and the silence at the sampling rate itself", async () => {
    renderWithProviders(<SamplingPage />);
    await scene();
    typeIn(X.play.tone, "Hz", "4000");
    expect(status()).toContain(fill(S.edge, { tone: "4,000" }));
    typeIn(X.play.tone, "Hz", "8000");
    expect(status()).toContain(S.still);
    expect(screen.getByText(X.scene.silent)).toBeInTheDocument();
    // Three times the edge folds onto it: a lower tone, and only because the samples meet the crests.
    typeIn(X.play.tone, "Hz", "12000");
    expect(status()).toContain(`${fill(S.alias, { tone: "12,000", back: "4,000" })} ${S.quarter}`);
  });

  it("takes the whistle out with the filter, and rounds more coarsely with fewer bits", async () => {
    renderWithProviders(<SamplingPage />);
    await scene();
    typeIn(X.play.bits, "bit", "8");
    expect(status()).toContain(fill(S.rounding, { db: "48" }));
    act(() => fireEvent.click(screen.getByRole("switch", { name: X.play.filter })));
    expect(status()).toContain(fill(S.removed, { tone: "7,000" }));
    expect(screen.getByText(fill(X.scene.filtered, { hz: "7,000" }))).toBeInTheDocument();
  });

  it("lets the tone climb, and what comes back falls", async () => {
    vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance"] });
    renderWithProviders(<SamplingPage />);
    await scene();
    act(() => fireEvent.click(screen.getByRole("button", { name: PLAY.start })));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(500);
    });
    // Half a second of climbing is some 500 Hz.
    const tone = Number((sliderText(X.play.tone) ?? "").replace(/[^0-9]/g, ""));
    expect(tone).toBeGreaterThan(7000);
    expect(tone).toBeLessThan(8000);
    expect(status()).toContain(
      fill(S.alias, { tone: tone.toLocaleString("en"), back: (8000 - tone).toLocaleString("en") }),
    );
  }, 30_000);

  it("sets up the tone written with a single bit", async () => {
    renderWithProviders(<SamplingPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[5]));
    await waitFor(() =>
      expect(status()).toContain(`${fill(S.same, { tone: "997", back: "997" })} ${fill(S.rounding, { db: "6" })}`),
    );
    expect(sliderText(X.play.bits)).toMatch(/^1\b/);
  });

  it("previews the climbing tone, no controls", async () => {
    renderWithProviders(<SamplingPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

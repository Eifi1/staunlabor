/**
 * The echo that chirps' page against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the scene, the chart and the trick's
 * drawing, every equation explained; the pyramid's stairs at the start, the
 * first echo after 59.2 ms and the last after 236.1 ms; a clap, from 795 to
 * 471 Hz in 176.8 ms; Huygens' and Bilsen's "Set it up"; the sound off until
 * switched on; and the preview.
 *
 * The clap is read for a reader who asked for reduced motion, for whom it goes
 * straight to its end, every echo back, so no frame has to be waited for.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { StairsPage, StairsPreview } from "./stairs-page";
import { useTried } from "./tried";

const S = E.stairs;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
/** The play's line under the controls: what the echo does now. */
const status = () =>
  screen.getAllByRole("status").find((element) => / ms\b|stairs\.$/.test(element.textContent ?? ""))?.textContent;
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const scene = () => screen.findByRole("img", { name: S.view_scene });

beforeEach(() => {
  useTried.getState().forget();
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

describe("the echo that chirps", () => {
  it("draws the stairs, the echo and the trick, every equation explained, the pyramid's 92 steps at first", async () => {
    renderWithProviders(<StairsPage />);
    await scene();
    expect(screen.getByRole("img", { name: S.view_chart })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: S.view_trick })).toBeInTheDocument();
    // Five in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    expect(status()).toBe(fill(S.play.status.ready, { first: "59.2", last: "236.1", steps: "92" }));
    expect(sliderText(S.play.steps)).toMatch(/^92\b/);
    expect(screen.getByText(S.model.numbers)).toBeInTheDocument();
    expect(screen.getByText(S.sweet.numbers)).toBeInTheDocument();
  });

  it("claps, and all 92 steps answer: from 795 to 471 Hz in 176.8 ms", async () => {
    renderWithProviders(<StairsPage />);
    await scene();
    press(S.play.clap);
    await waitFor(() =>
      expect(status()).toBe(fill(S.play.status.done, { steps: "92", from: "795", to: "471", span: "176.8" })),
    );
    // A change to the stairs: nothing clapped yet.
    setSlider(S.play.steps, "10");
    await waitFor(() => expect(status()).toBe(fill(S.play.status.ready, { first: "59.2", last: "72.1", steps: "10" })));
  });

  it("sets up Huygens' steps at Chantilly and Bilsen's pyramid", async () => {
    renderWithProviders(<StairsPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[4]));
    await waitFor(() => expect(sliderText(S.play.tread_m)).toMatch(/^45\.9\b/));
    expect(status()).toBe(fill(S.play.status.ready, { first: "59.2", last: "82.5", steps: "10" }));
    act(() => fireEvent.click(buttons[0]));
    await waitFor(() => expect(sliderText(S.play.tread_m)).toMatch(/^26\.3\b/));
    press(S.play.clap);
    await waitFor(() =>
      expect(status()).toBe(fill(S.play.status.done, { steps: "92", from: "796", to: "471", span: "176.8" })),
    );
  });

  it("keeps the sound off until it is switched on", async () => {
    renderWithProviders(<StairsPage />);
    await scene();
    expect(screen.getByRole("switch", { name: E.play.sound })).not.toBeChecked();
  });

  it("previews the clap and its echoes, no controls", async () => {
    renderWithProviders(<StairsPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

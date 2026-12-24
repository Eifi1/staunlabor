/**
 * The white ring's page against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; the start, before a ring shows;
 * the first ring and the last; weak ammonia, whose ring stands nearer to it; a tube twice as long;
 * the check cases' "Set it up"; and the preview.
 *
 * Read for a reader who asked for reduced motion, so the film stands still.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { figures } from "./simulate/whitering";
import { WhiteringPage, WhiteringPreview } from "./whitering-page";

const X = E.whitering;
const S = X.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent)
    .join(" ");
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const scene = () => screen.findByRole("img", { name: X.view_scene });
const minutes = (n: string) => `${n} ${X.units.minutes}`;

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

describe("the white ring in the tube", () => {
  it("draws the tube, the chart and the three tubes, every equation explained", async () => {
    renderWithProviders(<WhiteringPage />);
    await scene();
    for (const name of [X.view_chart, X.view_trick]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Four in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    expect(status()).toContain(fill(S.before, { time: `0 ${X.units.seconds}` }));
    expect(screen.getByText(fill(X.scene.textbook, { cm: "59.4" }))).toBeInTheDocument();
    const half = fill(X.trick.tube, { cm: "50", time: `114 ${X.units.seconds}` });
    expect(screen.getByText(half)).toBeInTheDocument();
  });

  it("goes to the first ring and to the last", async () => {
    renderWithProviders(<WhiteringPage />);
    await scene();
    press(X.play.to_first);
    expect(status()).toContain(fill(S.first, { time: minutes("7.6"), cm: "56.3", other: "43.7" }));
    press(X.play.to_last);
    expect(status()).toContain(fill(S.rest, { time: `7.2 ${X.units.hours}`, cm: "76.8" }));
  });

  it("shows weak ammonia's first ring nearer to the ammonia", async () => {
    renderWithProviders(<WhiteringPage />);
    await scene();
    press(X.play.to_first);
    setSlider(X.play.nh3, 0);
    // The slider is logarithmic: its lowest place is the weakest source.
    const shown = figures({ nh3_hpa: 0.3, hcl_hpa: 220, length_cm: 100 });
    expect(shown.first_share).toBeLessThan(0.5);
    expect(status()).toContain(`${(100 * shown.first_share).toFixed(1)} cm`);
  });

  it("waits four times as long in twice the tube, at the same fraction", async () => {
    renderWithProviders(<WhiteringPage />);
    await scene();
    press(X.play.to_first);
    setSlider(X.play.length, 200);
    expect(status()).toContain(fill(S.first, { time: minutes("30.5"), cm: "112.6", other: "87.4" }));
  });

  it("sets up the check with weak ammonia at its first ring", async () => {
    renderWithProviders(<WhiteringPage />);
    await scene();
    const cases = screen.getAllByRole("button", { name: new RegExp(E.checks.set_up) });
    act(() => fireEvent.click(cases[3]));
    expect(status()).toContain("45.0 cm");
  });

  it("shows only the tube in the preview", async () => {
    renderWithProviders(<WhiteringPreview paused />);
    await scene();
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.queryByRole("slider")).toBeNull();
  });
});

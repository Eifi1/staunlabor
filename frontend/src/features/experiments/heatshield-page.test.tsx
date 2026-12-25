/**
 * The page of the way home from space against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; the buttons' noses and ways home and what is
 * said of them; the check cases' "Set it up"; and the preview.
 *
 * Read for a reader who asked for reduced motion.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { HeatshieldPage, HeatshieldPreview } from "./heatshield-page";

const X = E.heatshield;
const S = X.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent)
    .join(" ");
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const scene = () => screen.findByRole("img", { name: X.view_entry });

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

describe("the way home from space", () => {
  it("draws the entry and the three charts, every equation explained", async () => {
    renderWithProviders(<HeatshieldPage />);
    await scene();
    for (const label of [X.view_flight, X.view_noses, X.view_angles]) {
      expect(screen.getByLabelText(label)).toBeInTheDocument();
    }
    // Four in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    expect(status()).toContain(fill(S.slow, { km: "18" }));
    expect(status()).toContain(fill(S.gentle, { g: "8.5" }));
  });

  it("melts any metal behind a pointed nose only, which also hits the ground", async () => {
    renderWithProviders(<HeatshieldPage />);
    await scene();
    const [melts, holds] = [S.melts, S.holds].map((line) => line.slice(line.lastIndexOf("abzustrahlen.") + 13));
    expect(status()).toContain(holds);
    press(X.play.pointed);
    expect(status()).toContain(melts);
    expect(status()).toContain(fill(S.ground, { v: "613" }));
    press(X.play.ball);
    expect(status()).toContain(holds);
  });

  it("leaves the air again on a flat way from the Moon and brakes too hard on a steep one", async () => {
    renderWithProviders(<HeatshieldPage />);
    await scene();
    expect(screen.queryByText(X.play.glow)).not.toBeInTheDocument();
    press(X.play.flat);
    expect(status()).toContain(fill(S.out, { v: "10.2" }));
    expect(screen.getByText(X.play.glow)).toBeInTheDocument();
    press(X.play.steep);
    expect(status()).toContain(fill(S.hard, { g: "27.6" }));
  });

  it("sets up the ball that falls straight down", async () => {
    renderWithProviders(<HeatshieldPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    expect(sliderText(X.play.path_deg)).toMatch(/^90\b/);
    expect(sliderText(X.play.nose_share)).toMatch(/^50\b/);
    expect(status()).toContain(fill(S.hard, { g: "165.5" }));
  });

  it("previews the entry, no controls", async () => {
    renderWithProviders(<HeatshieldPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

/**
 * The page `galaxyspiral` against a mocked engine whose defaults are the real engine's (`src/test/experiments.ts`): the drawings, every
 * equation explained; what becomes of each of the three arms; the sliders each has; the ring where no arm comes; a check case's "Set it
 * up"; the preview.
 *
 * Read for a reader who asked for reduced motion, so the disc stands still until the time is set.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { GalaxyspiralPage, GalaxyspiralPreview } from "./galaxyspiral-page";

const X = E.galaxyspiral;
const P = X.play;
const plain = (text: string | null | undefined) => (text ?? "").replace(/\u00a0/g, " ");
const fill = (line: string, values: Record<string, string>) =>
  plain(Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const disc = () => screen.findByRole("img", { name: X.view_disc });
/** The page's own line: the kit's tiles have status regions of their own. */
const says = (line: string, values: Record<string, string>) =>
  expect(screen.getAllByRole("status").map((region) => plain(region.textContent))).toContain(fill(line, values));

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

describe("the arm that stays while its stars go", () => {
  it("draws the disc, the angles and the ovals, and explains every equation", async () => {
    renderWithProviders(<GalaxyspiralPage />);
    const drawing = await disc();
    for (const name of [X.view_pitch, X.sweet.view_alike, X.sweet.view_turned])
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Four in the background, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    expect(drawing.querySelectorAll('[data-part="arm"]')).toHaveLength(2);
    says(P.status.start, { pitch: "15.0" });
  });

  it("winds up an arm of always the same stars", async () => {
    renderWithProviders(<GalaxyspiralPage />);
    await disc();
    setSlider(P.sliders.myr, 10000);
    says(P.status.material, { years: "10,000", pitch: "0.12" });
    expect(screen.queryByText(P.tiles.passing)).not.toBeInTheDocument();
    expect(screen.queryByRole("slider", { name: P.sliders.pattern_km_s_kpc })).not.toBeInTheDocument();
  });

  it("winds up free ovals more slowly", async () => {
    renderWithProviders(<GalaxyspiralPage />);
    await disc();
    pick(P.modes.ovals);
    setSlider(P.sliders.myr, 1000);
    says(P.status.ovals, { years: "1,000", pitch: "3.2", share: "37" });
    expect(screen.getByText(P.tiles.closest)).toBeInTheDocument();
  });

  it("keeps a wave's arm while its first stars go, and begins afresh with another arm", async () => {
    renderWithProviders(<GalaxyspiralPage />);
    const drawing = await disc();
    pick(P.modes.wave);
    expect(drawing.querySelector('[data-part="level"]')).toBeInTheDocument();
    setSlider(P.sliders.myr, 1000);
    says(P.status.wave, { years: "1,000", pitch: "15.0", share: "33" });
    // A slow wave: the ring where both turn alike lies outside the disc.
    setSlider(P.sliders.pattern_km_s_kpc, 15);
    expect(drawing.querySelector('[data-part="level"]')).not.toBeInTheDocument();
    pick(P.modes.material);
    says(P.status.start, { pitch: "15.0" });
  });

  it("sets up the notes' free ovals", async () => {
    renderWithProviders(<GalaxyspiralPage />);
    await disc();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    await waitFor(() => expect(sliderText(P.sliders.radius_kpc)).toMatch(/^8\.4/));
    says(P.status.ovals, { years: "10,000", pitch: "0.79", share: "35" });
  });

  it("previews the wave, no controls", async () => {
    renderWithProviders(<GalaxyspiralPreview paused />);
    expect(plain((await disc()).textContent)).toContain(fill(X.scene.years, { n: "20" }));
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

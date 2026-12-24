/**
 * The page of the galaxy too fast at its edge against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; what is seen, too slow at the edge;
 * heavy stars, right at the edge and wrong inside; the best halo and the other law; the check cases'
 * "Set it up"; and the preview.
 *
 * Read for a reader who asked for reduced motion, so the galaxy stands still at 400 million years.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { DarkmatterPage, DarkmatterPreview } from "./darkmatter-page";

const X = E.darkmatter;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent)
    .join(" ");
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const galaxy = () => screen.findByRole("img", { name: X.view_scene });
const ring = (key: "slow" | "fast" | "level", r: string, measured: string, model: string, error = "") =>
  fill(X.play.status[key], { r, measured, model, error });
const off = (miss: string) => fill(X.play.status.miss, { miss });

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

describe("too fast at the edge", () => {
  it("draws the galaxy, the speeds and the weights, every equation explained", async () => {
    renderWithProviders(<DarkmatterPage />);
    await galaxy();
    expect(screen.getByRole("img", { name: X.view_curve })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_mass })).toBeInTheDocument();
    // Four in the mathematical background, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    expect(screen.getByText(X.sweet.answer)).toBeInTheDocument();
    expect(screen.getByText(fill(X.scene.years, { n: "400" }))).toBeInTheDocument();
  });

  it("starts with what is seen, far too slow at the edge", async () => {
    renderWithProviders(<DarkmatterPage />);
    await galaxy();
    expect(status()).toContain(`${ring("slow", "44.1", "149.0", "64.7")} ${off("27.6")}`);
    expect(screen.queryByText(X.play.halo_tile)).not.toBeInTheDocument();
  });

  it("puts the edge right with heavy stars, and the inside wrong", async () => {
    renderWithProviders(<DarkmatterPage />);
    await galaxy();
    press(X.play.heavy);
    expect(status()).toContain(ring("level", "44.1", "149.0", "148.5", "3.0"));
    setSlider(X.play.ring, "21");
    expect(status()).toContain(`${ring("fast", "6.7", "144.0", "324.8")} ${off("61.4")}`);
  });

  it("finds the best halo, and lets the other law try without one", async () => {
    renderWithProviders(<DarkmatterPage />);
    await galaxy();
    press(X.play.fit);
    expect(sliderText(X.play.halo_speed)).toMatch(/143/);
    expect(sliderText(X.play.core)).toMatch(/2\.7/);
    expect(status()).toContain(`${ring("level", "44.1", "149.0", "150.8", "3.0")} ${off("1.1")}`);
    expect(screen.getByText(X.play.halo_tile)).toBeInTheDocument();
    pick(X.play.law);
    expect(status()).toContain(`${ring("fast", "44.1", "149.0", "168.2")} ${off("3.7")}`);
    expect(screen.queryByText(X.play.halo_tile)).not.toBeInTheDocument();
  });

  it("sets up the best halo of the last check case", async () => {
    renderWithProviders(<DarkmatterPage />);
    await galaxy();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[5]));
    await waitFor(() => expect(status()).toContain(off("1.1")));
    expect(sliderText(X.play.halo_speed)).toMatch(/143/);
  });

  it("previews the galaxy, no controls", async () => {
    renderWithProviders(<DarkmatterPreview paused />);
    expect(await galaxy()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

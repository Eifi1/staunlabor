/**
 * The page of the sling into space against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`):
 * the drawings, every equation explained; what is said of the page's sling, of one straight up and of an arm of steel;
 * the length that changes the turns but not the arm's mass; a check case's "Set it up"; and the preview.
 *
 * Read for a reader who asked for reduced motion.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { SpinlaunchPage, SpinlaunchPreview } from "./spinlaunch-page";

const X = E.spinlaunch;
const S = X.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent)
    .join(" ");
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const scene = () => screen.findByRole("img", { name: X.view_sling });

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

describe("the sling into space", () => {
  it("draws the sling and its flight, the arms' chart and the two lengths, every equation explained", async () => {
    renderWithProviders(<SpinlaunchPage />);
    await scene();
    for (const label of [X.view_arm, X.view_length]) expect(screen.getByLabelText(label)).toBeInTheDocument();
    // Five in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    expect(status()).toContain(fill(S.arm, { loads: "5.0" }));
    expect(status()).toContain(fill(S.below, { km: "66.5" }));
  });

  it("gets into space straight up, and comes back", async () => {
    renderWithProviders(<SpinlaunchPage />);
    await scene();
    press(X.play.upright);
    expect(sliderText(X.play.angle_deg)).toMatch(/^90\b/);
    expect(status()).toContain(fill(S.space, { km: "211.2" }));
    press(X.play.slanting);
    expect(status()).toContain(fill(S.below, { km: "66.5" }));
  });

  it("asks for more than a million loads of steel", async () => {
    renderWithProviders(<SpinlaunchPage />);
    await scene();
    pick(X.play.materials.steel);
    expect(status()).toContain(S.huge);
    pick(X.play.materials.composite);
    expect(status()).toContain(fill(S.arm, { loads: "1,157" }));
  });

  it("does not make the arm heavier by making it longer", async () => {
    renderWithProviders(<SpinlaunchPage />);
    await scene();
    setSlider(X.play.arm_m, 90);
    expect(sliderText(X.play.arm_m)).toMatch(/^90\b/);
    expect(status()).toContain(fill(S.arm, { loads: "5.0" }));
  });

  it("sets up the patent's example", async () => {
    renderWithProviders(<SpinlaunchPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    expect(sliderText(X.play.speed_m_s)).toMatch(/^2\.80\b/);
    expect(sliderText(X.play.arm_m)).toMatch(/^50\b/);
    expect(status()).toContain(fill(S.below, { km: "57.4" }));
  });

  it("previews the sling, no controls", async () => {
    renderWithProviders(<SpinlaunchPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

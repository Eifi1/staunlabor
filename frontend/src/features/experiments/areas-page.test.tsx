/**
 * The page of the equal areas against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; the comet sixty times as fast
 * near the sun; Mercury and the earth in days; a circle, where near and far are one; the check
 * cases' "Set it up"; and the preview.
 *
 * Read for a reader who asked for reduced motion, so the comet stands still.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { AreasPage, AreasPreview } from "./areas-page";

const X = E.areas;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent)
    .join(" ");
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const path = () => screen.findByRole("img", { name: X.view_orbit });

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

describe("fast when near, slow when far", () => {
  it("draws the path, the speed and Newton's triangles, every equation explained", async () => {
    renderWithProviders(<AreasPage />);
    await path();
    expect(screen.getByRole("img", { name: X.view_pace })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_trick })).toBeInTheDocument();
    // Five in the mathematical background, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(13);
    expect(screen.getByText(X.sweet.answer)).toBeInTheDocument();
  });

  it("starts with Halley's comet, sixty times as fast near the sun", async () => {
    renderWithProviders(<AreasPage />);
    await path();
    expect(status()).toContain(fill(X.play.status.years, { ratio: "60", near: "14.6", lap: "76.0", parts: "12" }));
    expect(screen.getByText("35.3 au · 0.91 km/s")).toBeInTheDocument();
    expect(screen.getByText("0.59 au · 54.5 km/s")).toBeInTheDocument();
  });

  it("tells Mercury and the earth in days", async () => {
    renderWithProviders(<AreasPage />);
    await path();
    press(X.play.mercury);
    expect(status()).toContain(fill(X.play.status.days, { ratio: "1.52", near: "38.2", lap: "88.0", parts: "12" }));
    expect(screen.getByText(X.play.always)).toBeInTheDocument();
    press(X.play.earth);
    expect(status()).toContain(fill(X.play.status.days, { ratio: "1.03", near: "180.7", lap: "365.3", parts: "12" }));
    press(X.play.halley);
    expect(sliderText(X.play.size)).toMatch(/17\.94/);
  });

  it("knows no near and far on a circle", async () => {
    renderWithProviders(<AreasPage />);
    await path();
    press(X.play.earth);
    setSlider(X.play.shape, "0");
    expect(status()).toContain(fill(X.play.status.circle, { speed: "29.8" }));
    expect(screen.getByText(X.play.never)).toBeInTheDocument();
  });

  it("sets up the comet on the first day of 2000", async () => {
    renderWithProviders(<AreasPage />);
    await path();
    press(X.play.mercury);
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[2]));
    await waitFor(() => expect(sliderText(X.play.size)).toMatch(/17\.94/));
    expect(screen.getByText("25.5 au · 4.49 km/s")).toBeInTheDocument();
  });

  it("previews the path, no controls", async () => {
    renderWithProviders(<AreasPreview paused />);
    expect(await path()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

/**
 * The page of the bus to Mars against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; the start, which misses Mars
 * by 85 days; the bus and the one after it; a launch that comes too late, a push that is too small
 * and one that is stronger; the check cases' "Set it up"; and the preview.
 *
 * Read for a reader who asked for reduced motion, so the flight stands still.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { MarsPage, MarsPreview } from "./mars-page";

const X = E.mars;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent)
    .join(" ");
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const scene = () => screen.findByRole("img", { name: X.view_scene });
const MISSED = fill(X.play.status_late, { days: "259", gap: "84.6", km: "172", next: "684" });
const MET = fill(X.play.status_met, { days: "259", next: "780" });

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

describe("the bus to Mars", () => {
  it("draws the way, the distance and the timetable, every equation explained", async () => {
    renderWithProviders(<MarsPage />);
    await scene();
    expect(screen.getByRole("img", { name: X.view_chart })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_trick })).toBeInTheDocument();
    // Six in the mathematical background, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(14);
    // The timetable's wait, and its buses in the chart.
    expect(screen.getByText(fill(X.trick.wait, { n: "454" }))).toBeInTheDocument();
    expect(screen.getByText(fill(X.chart.bus, { day: "684" }))).toBeInTheDocument();
  });

  it("misses Mars on the day it is nearest, and meets it with the bus", async () => {
    renderWithProviders(<MarsPage />);
    await scene();
    expect(status()).toContain(MISSED);
    press(X.play.bus);
    expect(status()).toContain(MET);
    expect(sliderText(X.play.day)).toMatch(/684/);
    // The slider holds no third bus: the first one again.
    press(X.play.bus);
    expect(status()).toContain(MET);
    expect(sliderText(X.play.day)).toMatch(/96/);
    press(X.play.nearest);
    expect(status()).toContain(MISSED);
  });

  it("finds Mars gone when it starts too soon", async () => {
    renderWithProviders(<MarsPage />);
    await scene();
    setSlider(X.play.day, "-200");
    expect(status()).toContain(fill(X.play.status_early, { days: "259", gap: "91.6", km: "185", next: "104" }));
  });

  it("turns round before Mars with too small a push, and no bus runs", async () => {
    renderWithProviders(<MarsPage />);
    await scene();
    setSlider(X.play.push, "2");
    expect(status()).toContain(fill(X.play.status_short, { far: "197.8" }));
    expect(screen.getByText(X.chart.none)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: X.play.bus })).toBeDisabled();
    press(X.play.sparing);
    expect(status()).toContain(MISSED);
  });

  it("sets up the faster flight", async () => {
    renderWithProviders(<MarsPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[5]));
    await waitFor(() => expect(status()).toContain(fill(X.play.status_met, { days: "155", next: "780" })));
    expect(sliderText(X.play.push)).toMatch(/4\.00/);
  });

  it("previews the flight, no controls", async () => {
    renderWithProviders(<MarsPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

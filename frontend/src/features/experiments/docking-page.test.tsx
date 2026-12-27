/**
 * The page of the ship that brakes to catch up against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; the ship waiting behind the station; pushed ahead
 * nearer for ten minutes and farther after a lap; the fitting brake that brings it there, and the last push that stops it; a
 * new start with another gap; a check case's "Set it up"; the preview.
 *
 * Read for a reader who asked for reduced motion, so the flight stands still and its time is set by hand.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { DockingPage, DockingPreview } from "./docking-page";

const X = E.docking;
const P = X.play;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const scene = () => screen.findByRole("img", { name: X.view_scene });
const waiting = (gap: string) => fill(P.status.waiting, { gap });
const lap = (laps: string) => fill(X.drawing.lap, { laps });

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

describe("the ship that brakes to catch up", () => {
  it("waits behind the station, both drawings there and every equation explained", async () => {
    renderWithProviders(<DockingPage />);
    await scene();
    expect(screen.getByRole("img", { name: X.view_chart })).toBeInTheDocument();
    // Four in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    expect(screen.getByText(waiting("5.0"))).toBeInTheDocument();
    expect(screen.queryByRole("slider", { name: P.time })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: P.stop })).toBeDisabled();
  });

  it("comes nearer for ten minutes when pushed ahead, and is farther away after a lap", async () => {
    renderWithProviders(<DockingPage />);
    await scene();
    press(P.push_ahead);
    expect(await screen.findByText(P.status.same)).toBeInTheDocument();
    setSlider(P.time, "10");
    expect(await screen.findByText(P.status.nearer_above)).toBeInTheDocument();
    setSlider(P.time, "80");
    expect(await screen.findByText(P.status.farther_above)).toBeInTheDocument();
    // Five laps on the flight is over: 5 km more behind with each.
    setSlider(P.time, "462.9");
    expect(await screen.findByText(fill(P.status.over, { laps: "5", km: "30.0" }))).toBeInTheDocument();
    expect(screen.getByRole("button", { name: P.push_ahead })).toBeDisabled();
  });

  it("arrives after the fitting brake, and a last push stops it there", async () => {
    renderWithProviders(<DockingPage />);
    await scene();
    press(P.fit);
    await screen.findByRole("slider", { name: P.time });
    setSlider(P.time, "46");
    expect(await screen.findByText(P.status.nearer_below)).toBeInTheDocument();
    expect(screen.getByText(lap("0.50"))).toBeInTheDocument();
    setSlider(P.time, "89.8");
    expect(await screen.findByText(fill(P.status.there, { min: "90", v: "0.30" }))).toBeInTheDocument();
    press(P.stop);
    expect(await screen.findByText(P.status.moored)).toBeInTheDocument();
  });

  it("takes three times as long with a third of the brake", async () => {
    renderWithProviders(<DockingPage />);
    await scene();
    pick("3");
    press(P.fit);
    await screen.findByRole("slider", { name: P.time });
    setSlider(P.time, "269.1");
    expect(await screen.findByText(fill(P.status.there, { min: "269", v: "0.12" }))).toBeInTheDocument();
  });

  it("begins anew with another gap", async () => {
    renderWithProviders(<DockingPage />);
    await scene();
    press(P.push_up);
    await screen.findByRole("slider", { name: P.time });
    setSlider(P.gap, "8");
    expect(await screen.findByText(waiting("8.0"))).toBeInTheDocument();
    press(P.push_down);
    await screen.findByRole("slider", { name: P.time });
    setSlider(P.time, "20");
    expect(await screen.findByText(P.status.nearer_below)).toBeInTheDocument();
  });

  it("sets a check case up: a whole lap after a push ahead", async () => {
    renderWithProviders(<DockingPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[2]));
    expect(await screen.findByText(P.status.farther_level)).toBeInTheDocument();
    expect(screen.getByText(lap("1.00"))).toBeInTheDocument();
    expect(sliderText(P.push)).toMatch(/^0\.30/);
  });

  it("previews the ship on its way, no controls", async () => {
    renderWithProviders(<DockingPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.getByText(lap("0.00"))).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

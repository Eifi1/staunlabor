/**
 * The page of the five Lagrange points against a mocked engine whose defaults are the real one's
 * (`src/test/experiments.ts`): the drawings, every equation explained; the Webb telescope's point,
 * left after 122 days; the Trojans, which stay; the point itself; L4 past its limit; a check case's
 * "Set it up"; and the preview.
 *
 * Read for a reader who asked for reduced motion, so the whole way stands drawn.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { LagrangePage, LagrangePreview } from "./lagrange-page";

const X = E.lagrange;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent)
    .join(" ");
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const choose = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const scene = () => screen.findByRole("img", { name: X.view_scene });
const days = (n: string) => fill(X.play.in_days, { n });
const years = (n: string) => fill(X.play.in_years, { n });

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

describe("the five Lagrange points", () => {
  it("draws the points, the hill and the two ways, every equation explained", async () => {
    renderWithProviders(<LagrangePage />);
    await scene();
    expect(screen.getByRole("img", { name: X.view_hill })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_drift })).toBeInTheDocument();
    // Five in the mathematical background, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
  });

  it("starts beside the Webb telescope's point and leaves it after 122 days", async () => {
    renderWithProviders(<LagrangePage />);
    await scene();
    expect(status()).toContain(fill(X.play.status.left, { point: "L2", time: days("122") }));
    expect(screen.getByText(fill(X.play.after, { time: days("122") }))).toBeInTheDocument();
    expect(screen.getByText(X.play.loop_none)).toBeInTheDocument();
    expect(screen.queryByText(X.play.hill_tile)).not.toBeInTheDocument();
  });

  it("keeps Jupiter's Trojans by themselves, and goes back to the start", async () => {
    renderWithProviders(<LagrangePage />);
    await scene();
    press(X.play.trojans);
    const far = `79.00 ${X.play.mkm}`;
    const stays = { point: "L4", time: years("295"), far, loop: years("147") };
    expect(status()).toContain(fill(X.play.status.stays, stays));
    expect(screen.getByText(X.play.growth_none)).toBeInTheDocument();
    expect(screen.getByText(X.play.hill_tile)).toBeInTheDocument();
    press(X.play.webb);
    expect(status()).toContain(fill(X.play.status.left, { point: "L2", time: days("122") }));
  });

  it("stands still on the point itself, which holds a small deviation only at L4 and L5", async () => {
    renderWithProviders(<LagrangePage />);
    await scene();
    setSlider(X.play.offset, "0");
    expect(status()).toContain(fill(X.play.status.exact, { point: "L2" }));
    choose("L5");
    expect(status()).toContain(fill(X.play.status.exact_holds, { point: "L5" }));
  });

  it("sets up the heavy moon at the limit, where a start too far beside L4 is lost", async () => {
    renderWithProviders(<LagrangePage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[5]));
    await waitFor(() => expect(sliderText(X.play.ratio)).toMatch(/25/));
    expect(screen.getByRole("radio", { name: X.play.pairs.moon })).toBeChecked();
    setSlider(X.play.offset, "20");
    expect(status()).toContain(fill(X.play.status.left_far, { point: "L4", time: days("38") }));
  });

  it("takes the true masses with another pair", async () => {
    renderWithProviders(<LagrangePage />);
    await scene();
    choose(X.play.pairs.moon);
    expect(sliderText(X.play.ratio)).toMatch(/81\.30/);
  });

  it("shows a loop beside L4 on the overview, without the play's controls", async () => {
    renderWithProviders(<LagrangePreview paused />);
    await scene();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});

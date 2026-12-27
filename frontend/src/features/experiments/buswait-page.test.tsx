/**
 * The page of the bus stop against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the
 * drawings, every equation explained; the status at the clock, below, at and beyond chance; the time jump; the visitor's own
 * wait; the check cases' "Set it up"; and the preview.
 *
 * Read for a reader who asked for reduced motion, so the stop stands still until a button moves it on.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { BuswaitPage, BuswaitPreview } from "./buswait-page";

const X = E.buswait;
const P = X.play;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const scene = () => screen.findByRole("img", { name: X.view_scene });
const shares = () => screen.getByRole("img", { name: X.view_shares });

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

describe("the bus that is always late", () => {
  it("draws the stop, the shares and the curve, and explains every equation", async () => {
    renderWithProviders(<BuswaitPage />);
    expect(await scene()).toHaveTextContent(fill(X.scene.every, { m: "10.0" }));
    expect(shares()).toHaveTextContent(fill(X.shares.gaps, { p: "37" }));
    expect(shares()).toHaveTextContent(fill(X.shares.people, { p: "74" }));
    expect(screen.getByRole("img", { name: X.view_chart })).toBeInTheDocument();
    // Two in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(9);
    expect(screen.getByText(fill(P.status.chance, { wait: "10.0" }))).toBeInTheDocument();
  }, 60_000);

  it("says what each spread comes to: the clock's half gap, more of it, and more than a whole one", async () => {
    renderWithProviders(<BuswaitPage />);
    await scene();
    setSlider(P.spread, 0);
    expect(screen.getByText(fill(P.status.clock, { wait: "5.0" }))).toBeInTheDocument();
    expect(shares()).toHaveTextContent(fill(X.shares.people, { p: "0" }));
    setSlider(P.spread, 50);
    expect(screen.getByText(fill(P.status.uneven, { wait: "6.3", extra: "25.0" }))).toBeInTheDocument();
    setSlider(P.spread, 150);
    expect(screen.getByText(fill(P.status.together, { wait: "16.3" }))).toBeInTheDocument();
  }, 60_000);

  it("keeps the same day when only the mean gap is changed", async () => {
    renderWithProviders(<BuswaitPage />);
    const drawing = await scene();
    const before = drawing.querySelectorAll("rect").length;
    setSlider(P.every, 20);
    expect(screen.getByText(fill(P.status.chance, { wait: "20.0" }))).toBeInTheDocument();
    expect(drawing).toHaveTextContent(fill(X.scene.every, { m: "20.0" }));
    expect(drawing.querySelectorAll("rect")).toHaveLength(before);
  }, 60_000);

  it("lets the visitor come once, and the time jump brings the bus", async () => {
    renderWithProviders(<BuswaitPage />);
    await scene();
    press(P.come);
    expect(screen.getByRole("button", { name: P.come })).toBeDisabled();
    press(P.jump);
    expect(screen.getByRole("button", { name: P.come })).toBeEnabled();
  }, 60_000);

  it("sets the check cases up", async () => {
    renderWithProviders(<BuswaitPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    expect(sliderText(P.spread)).toMatch(/^57/);
    expect(screen.getByText(fill(P.status.uneven, { wait: "4.4", extra: "32.0" }))).toBeInTheDocument();
    act(() => fireEvent.click(buttons[5]));
    expect(sliderText(P.every)).toMatch(/^10/);
    expect(screen.getByText(fill(P.status.chance, { wait: "10.0" }))).toBeInTheDocument();
  }, 60_000);

  it("previews the stop, no controls", async () => {
    renderWithProviders(<BuswaitPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

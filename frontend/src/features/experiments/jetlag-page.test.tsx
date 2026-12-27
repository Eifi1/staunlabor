/**
 * The jet lag's page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the drawings,
 * every equation explained; nine time zones and the long way round; a clock of exactly 24 hours, also on the turn; the clocks
 * at a chosen day; the days started and paused; a check case's "Set it up"; the preview.
 *
 * Read for a reader who asked for reduced motion, so the days stand still until they are started.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { JetlagPage, JetlagPreview } from "./jetlag-page";

const X = E.jetlag;
const P = X.play;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const scene = () => screen.findByRole("img", { name: X.view_scene });
// The page's own line: the frame has a second status region, empty and for screen readers only.
const status = () =>
  screen.getAllByRole("status").find((element) => element.className.includes("text-primary"))?.textContent;
const inner = (time: string) => fill(X.scene.inner, { time });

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

describe("the clock in the head runs late", () => {
  it("draws the two heads and the charts, every equation explained, east longer than west", async () => {
    renderWithProviders(<JetlagPage />);
    await scene();
    expect(screen.getByLabelText(X.view_chart)).toBeInTheDocument();
    expect(screen.getByLabelText(X.view_catching)).toBeInTheDocument();
    expect(screen.getByLabelText(X.view_zones)).toBeInTheDocument();
    // Three in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(10);
    expect(status()).toBe(fill(P.status.east, { east: "8.7", west: "5.9" }));
    expect(screen.getByText(inner("6:00"))).toBeInTheDocument();
    expect(screen.getByText(inner("18:00"))).toBeInTheDocument();
  });

  it("goes the long way after nine time zones east", async () => {
    renderWithProviders(<JetlagPage />);
    await scene();
    press(P.nine);
    expect(status()).toBe(`${fill(P.status.east, { east: "19.9", west: "7.7" })} ${P.status.east_long}`);
  });

  it("takes as long either way with a day of exactly 24 hours, and stands still at twelve", async () => {
    renderWithProviders(<JetlagPage />);
    await scene();
    press(P.exact);
    expect(status()).toBe(fill(P.status.same, { days: "6.3" }));
    setSlider(P.zones, "12");
    expect(status()).toBe(P.status.stuck);
    press(P.measured);
    press(P.start);
    expect(status()).toBe(fill(P.status.east, { east: "8.7", west: "5.9" }));
    setSlider(P.zones, "0");
    expect(status()).toBe(P.status.none);
  });

  it("finds west harder for a clock that runs fast", async () => {
    renderWithProviders(<JetlagPage />);
    await scene();
    setSlider(P.period, "23.6");
    expect(status()).toBe(fill(P.status.west, { east: "5.9", west: "8.0" }));
  });

  it("shows both clocks on the day chosen", async () => {
    renderWithProviders(<JetlagPage />);
    await scene();
    setSlider(P.day, "21");
    expect(screen.getByText(inner("11:58"))).toBeInTheDocument();
    expect(screen.getByText(inner("12:01"))).toBeInTheDocument();
  });

  it("lets a day be typed while the days run: they stand once the reader is in the field", async () => {
    renderWithProviders(<JetlagPage />);
    await scene();
    press("Start");
    expect(screen.getByRole("button", { name: /pause/i })).toBeInTheDocument();
    act(() => screen.getByRole("textbox", { name: `${P.day} (d)` }).focus());
    expect(screen.queryByRole("button", { name: /pause/i })).not.toBeInTheDocument();
  });

  it("starts the days for a reader who asks for them, and sets a check case up", async () => {
    renderWithProviders(<JetlagPage />);
    await scene();
    press("Start");
    expect(screen.queryByRole("button", { name: "Start" })).not.toBeInTheDocument();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[4]));
    expect(status()).toBe(fill(P.status.same, { days: "6.3" }));
  });

  it("previews the two heads, no controls", async () => {
    renderWithProviders(<JetlagPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

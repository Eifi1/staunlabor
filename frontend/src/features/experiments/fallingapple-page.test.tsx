/**
 * The falling apple, the page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the throw from the side, as
 * the apple sees it and the trick's chart, every equation explained; the status lines before a throw and at its end with settings that give
 * them; a throw that runs; a check case by "Set it up"; the preview.
 *
 * Most throws are read for a reader who asked for reduced motion, for whom they go straight to the end, so no frame has to be waited for.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { FallingapplePage, FallingapplePreview } from "./fallingapple-page";

const X = E.fallingapple;
const P = X.play;
/** Hard spaces as plain ones, on both sides. */
const plain = (text: string) => text.replace(/\u00a0/g, " ");
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const scene = () => screen.findByRole("img", { name: X.view_scene });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const lines = () => screen.getAllByRole("status").map((region) => plain(region.textContent));
/** Whether the page's own line says so: the kit's tiles have status regions of their own. */
const says = (line: string, values: Record<string, string> = {}) =>
  expect(lines()).toContain(plain(fill(line, values)));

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

describe("the falling apple", () => {
  it("draws the throw, what the apple sees and the trick, every equation explained", async () => {
    renderWithProviders(<FallingapplePage />);
    await scene();
    expect(screen.getByRole("img", { name: X.view_apple })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_trick })).toBeInTheDocument();
    // Two in the model, three in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    says(P.status.ready_falls);
  });

  it("hits the falling apple at one speed and at another", async () => {
    renderWithProviders(<FallingapplePage />);
    await scene();
    press(P.launch);
    says(P.status.hit, { t: "0.65", high: "3.4" });
    setSlider(P.speed_m_s, 108);
    says(P.status.ready_falls);
    press(P.launch);
    says(P.status.hit, { t: "0.33", high: "5.0" });
  });

  it("misses an apple that lets go late, one that stays, and with air", async () => {
    renderWithProviders(<FallingapplePage />);
    await scene();
    setSlider(P.late_s, 0.2);
    says(P.status.ready_late, { late: "0.20" });
    press(P.launch);
    says(P.status.under, { gap: "1.09" });
    pick(P.apples.stays);
    says(P.status.ready_stays);
    press(P.launch);
    says(P.status.under, { gap: "2.11" });
    pick(P.apples.falls);
    setSlider(P.late_s, 0);
    pick(P.airs.with);
    press(P.launch);
    says(P.status.over, { gap: "0.13" });
  });

  it("says that a slow ball is on the ground before the tree", async () => {
    renderWithProviders(<FallingapplePage />);
    await scene();
    setSlider(P.speed_m_s, 18);
    press(P.launch);
    says(P.status.short, { t: "0.80" });
  });

  it("lets a throw run for a reader who did not ask for reduced motion", async () => {
    vi.unstubAllGlobals();
    renderWithProviders(<FallingapplePage />);
    await scene();
    press(P.launch);
    // In the air: neither the line from before the throw nor the one of a hit.
    expect(lines()).not.toContain(plain(P.status.ready_falls));
    expect(lines().some((line) => line.startsWith("Hit after"))).toBe(false);
  });

  it("sets up the apple that stays, aimed above it, and hits", async () => {
    renderWithProviders(<FallingapplePage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[2]));
    says(P.status.ready_stays);
    press(P.launch);
    says(P.status.hit, { t: "0.75", high: "5.5" });
  });

  it("previews the throw, no controls", async () => {
    renderWithProviders(<FallingapplePreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

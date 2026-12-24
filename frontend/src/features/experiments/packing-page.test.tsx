/**
 * The page of balls that order themselves against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the drawings, every equation explained, the tray as
 * it lies after a stop at once; shaken, and stopped; the balls laid by hand; a ball taken
 * out by the button and by a press on it; the check cases' "Set it up"; and the preview.
 *
 * Read for a reader who asked for reduced motion, so a shake shows its end alone.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { PackingPage, PackingPreview } from "./packing-page";

const X = E.packing;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const said = Object.values<string>(X.play.status).map((line) => line.split(/[{,]/)[0].trim());
/** The play's line: what the shaking does, or how many balls have six neighbours. */
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent ?? "")
    .find((text) => said.some((start) => start && text.startsWith(start)) || text.includes("balls inside"));
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const tray = () => screen.findByRole("img", { name: X.view_tray });
const start = fill(X.play.status.some, { six: "65", inner: "148", share: "44" });
const all = fill(X.play.status.all, { inner: "140" });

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

describe("balls that order themselves", () => {
  it("draws the tray, the attempts and the two stacks, every equation explained, after a stop at once", async () => {
    renderWithProviders(<PackingPage />);
    await tray();
    for (const name of [X.view_order, X.view_stacks]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Four in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    expect(sliderText(X.play.fade)).toMatch(/^0\.0\b/);
    expect(sliderText(X.play.strength)).toMatch(/^2\.0\b/);
    expect(status()).toBe(start);
  });

  it("shakes the tray, stops at once when asked, and marks the attempt in the chart", async () => {
    renderWithProviders(<PackingPage />);
    await tray();
    setSlider(X.play.fade, "10");
    const chart = screen.getByRole("img", { name: X.view_order });
    const marks = () => chart.querySelectorAll("circle[stroke]").length;
    expect(marks()).toBe(0);
    press(X.play.shake);
    expect(status()).toBe(X.play.status.hard);
    expect(screen.getByRole("button", { name: X.play.take })).toBeDisabled();
    press(X.play.stop);
    await waitFor(() => expect(marks()).toBe(1), { timeout: 60_000 });
    expect(status()).toContain("balls inside have six neighbours");
    press("Start again");
    expect(status()).toBe(start);
    expect(marks()).toBe(0);
  }, 180_000);

  it("lays the balls by hand, and takes one out by the button or by a press on it", async () => {
    renderWithProviders(<PackingPage />);
    const drawing = await tray();
    press(X.play.squares);
    expect(status()).toBe(fill(X.play.status.none, { inner: "140" }));
    press(X.play.rows);
    expect(status()).toBe(all);
    press(X.play.take);
    expect(status()).toBe(fill(X.play.status.some, { six: "133", inner: "139", share: "96" }));
    act(() => fireEvent.click(drawing.querySelectorAll("circle")[3]));
    // The legend's five discs stand beside the balls left.
    expect(drawing.querySelectorAll("circle")).toHaveLength(193 + 5);
  });

  it("sets up the check cases: rows, squares, and a gap", async () => {
    renderWithProviders(<PackingPage />);
    await tray();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(3);
    act(() => fireEvent.click(buttons[0]));
    await waitFor(() => expect(status()).toBe(all));
    act(() => fireEvent.click(buttons[2]));
    await waitFor(() => expect(status()).toContain("133 of 139"));
  });

  it("previews the tray, no controls", async () => {
    renderWithProviders(<PackingPreview paused />);
    expect(await tray()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

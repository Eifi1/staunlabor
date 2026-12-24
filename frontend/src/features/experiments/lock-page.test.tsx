/**
 * The lock's page against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; the start's wrong key, the
 * key cut to fit slider by slider and turned; a key against the makers' rule; a master key and a
 * mixture that turn the lock too; another lock from the generator; the check cases' "Set it up";
 * the preview.
 *
 * Read for a reader who asked for reduced motion, for whom a key is in and turned at once.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { LockPage, LockPreview } from "./lock-page";

const X = E.lock;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const said = (key: keyof typeof X.play.status, values: Record<string, string> = {}) =>
  fill(X.play.status[key], { pins: "5", ...values });
const status = () => screen.getAllByRole("status").map((element) => element.textContent);
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const scene = () => screen.findByRole("img", { name: X.view_scene });
/** A figure's tile, its label and value. */
const tile = (label: string) => screen.getByText(label).closest(".\\@container")?.textContent ?? "";
const cut = (pin: number) => fill(X.play.cut_at, { pin: String(pin) });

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

describe("five pins and one key", () => {
  it("draws the lock and the chart, every equation explained, a wrong key in it", async () => {
    renderWithProviders(<LockPage />);
    await scene();
    expect(screen.getByRole("img", { name: X.view_chart })).toBeInTheDocument();
    // Four in the background, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    expect(status()).toContain(said("blocked", { at: "3", high: "1", low: "1" }));
    expect(tile(X.play.keys)).toContain("10,483");
    expect(screen.getByText(fill(X.play.of_all, { all: "16,807" }))).toBeInTheDocument();
  });

  it("turns once every cut is right", async () => {
    renderWithProviders(<LockPage />);
    await scene();
    press(X.play.turn);
    expect(screen.getByRole("button", { name: X.play.turn })).toBeEnabled();
    setSlider(cut(1), 2);
    await waitFor(() => expect(status()).toContain(said("blocked", { at: "4", high: "1", low: "0" })));
    setSlider(cut(4), 6);
    await waitFor(() => expect(status()).toContain(said("fits")));
    press(X.play.turn);
    expect(screen.getByRole("button", { name: X.play.turn })).toBeDisabled();
  });

  it("says when two neighbouring cuts are too far apart for any maker", async () => {
    renderWithProviders(<LockPage />);
    await scene();
    setSlider(cut(2), 1);
    setSlider(cut(3), 7);
    await waitFor(() => expect(status()).toContain(said("steep", { first: "2", second: "3", apart: "6", step: "4" })));
  });

  it("turns for the master key and for a mixture of both, one stranger's key in 328", async () => {
    renderWithProviders(<LockPage />);
    await scene();
    press(X.play.own);
    await waitFor(() => expect(status()).toContain(said("fits")));
    pick(X.play.kinds.master);
    expect(tile(X.play.one_in)).toContain("328");
    press(X.play.master_key);
    await waitFor(() => expect(status()).toContain(said("master")));
    press(X.play.mixed_key);
    await waitFor(() => expect(status()).toContain(said("mixed")));
  });

  it("makes another lock with another number of pins, and strangers' keys", async () => {
    renderWithProviders(<LockPage />);
    await scene();
    setSlider(X.play.pins, 7);
    await waitFor(() => expect(sliderText(cut(7))).toBeTruthy());
    expect(tile(X.play.keys)).toContain("408,623");
    setSlider(X.play.depths, 4);
    await waitFor(() => expect(sliderText(X.play.step)).toMatch(/^3\b/));
    expect(tile(X.play.keys)).toContain("16,384");
    press(X.play.stranger);
    press(X.play.other_lock);
    expect(tile(X.play.keys)).toContain("16,384");
  });

  it("sets up the lock with 32 keys and the one with six pins", async () => {
    renderWithProviders(<LockPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[4]));
    await waitFor(() => expect(status()).toContain(said("mixed")));
    expect(tile(X.play.opening)).toContain("32");
    act(() => fireEvent.click(buttons[5]));
    await waitFor(() => expect(tile(X.play.opening)).toContain("64"));
    expect(status()).toContain(said("mixed", { pins: "6" }));
  });

  it("previews the lock, no controls", async () => {
    renderWithProviders(<LockPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});

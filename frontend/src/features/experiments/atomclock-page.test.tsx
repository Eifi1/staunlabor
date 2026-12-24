/**
 * The page of the caesium fountain against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; the window swept with two
 * flashes and with one; the reader's microwave keeps the dots, another cloud clears them; the
 * clock left to itself finds the middle, or a neighbour; the check cases' "Set it up"; a toss run
 * to its count; the preview.
 *
 * Read for a reader who asked for reduced motion, so nothing flies until a button sends it.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { AtomclockPage, AtomclockPreview } from "./atomclock-page";

const X = E.atomclock;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent)
    .join(" ");
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const scene = () => screen.findByRole("img", { name: X.view_scene });
const fringes = () => screen.getByRole("img", { name: X.view_fringes });
const dots = () => fringes().querySelectorAll("circle");
const LEAP = fill(X.play.leap, { tosses: "1,000" });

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

describe("the clock whose pendulums are all alike", () => {
  it("draws the fountain, the fringes and both flashes' curves, every equation explained", async () => {
    renderWithProviders(<AtomclockPage />);
    await scene();
    expect(fringes()).toBeInTheDocument();
    expect(screen.getByLabelText(X.view_both).querySelectorAll("polyline")).toHaveLength(2);
    // Four in the mathematical background, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    expect(status()).toContain(X.play.status.none);
  });

  it("sweeps the window, keeps the dots as the microwave turns and clears them for another clock", async () => {
    renderWithProviders(<AtomclockPage />);
    await scene();
    press(X.play.sweep);
    await waitFor(() => expect(dots()).toHaveLength(101));
    expect(status()).toMatch(/5\.00 Hz/);
    setSlider(X.play.offset, "1");
    expect(sliderText(X.play.offset)).toMatch(/^1/);
    expect(dots()).toHaveLength(101);
    pick("5,000,000");
    expect(dots()).toHaveLength(0);
    pick(X.play.once);
    expect(screen.queryByRole("slider", { name: X.play.height })).not.toBeInTheDocument();
    press(X.play.sweep);
    await waitFor(() => expect(status()).toMatch(/99\.0/));
    press("Start again");
    expect(dots()).toHaveLength(0);
  });

  it("lets the clock find the middle, and from further off a neighbour it does not notice", async () => {
    renderWithProviders(<AtomclockPage />);
    await scene();
    pick(X.play.hand_clock);
    expect(status()).toContain(fill(X.play.status.settling, { tosses: "0", settling: "20" }));
    press(LEAP);
    await waitFor(() => expect(status()).toContain("After 1,000 tosses the mean is"));
    expect(screen.getByLabelText(fill(X.view_error, { settling: "20" }))).toBeInTheDocument();
    setSlider(X.play.offset_start, "1.5");
    press(LEAP);
    const wrong = fill(X.play.status.neighbour, { hz: "1.82", micros: "17" });
    await waitFor(() => expect(status()).toContain(wrong));
    for (let i = 0; i < 9; i += 1) press(LEAP);
    expect(screen.getByRole("button", { name: LEAP })).toBeDisabled();
  });

  it("shows with an arrow at the edge that a clock on an outer fringe asks past the window", async () => {
    renderWithProviders(<AtomclockPage />);
    await scene();
    pick(X.play.hand_clock);
    const beyond = () => document.querySelectorAll("[data-beyond]");
    expect(beyond()).toHaveLength(0);
    setSlider(X.play.offset_start, "5");
    press(LEAP);
    // It settles on the third fringe, at 5.47 Hz, so that even the lower of its two questions lies past the 5 Hz.
    await waitFor(() => expect(beyond()).toHaveLength(1));
  });

  it("sets up the check cases, in the reader's hand", async () => {
    renderWithProviders(<AtomclockPage />);
    await scene();
    pick(X.play.hand_clock);
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[2]));
    await waitFor(() => expect(screen.getByRole("radio", { name: X.play.once })).toBeChecked());
    expect(screen.getByRole("radio", { name: X.play.hand_you })).toBeChecked();
    expect(sliderText(X.play.offset)).toMatch(/^5/);
    act(() => fireEvent.click(buttons[4]));
    expect(screen.getByRole("radio", { name: "5,000,000" })).toBeChecked();
  });

  it("flies a toss to its count", async () => {
    renderWithProviders(<AtomclockPage />);
    await scene();
    press("Start");
    await waitFor(() => expect(dots().length).toBeGreaterThan(0), { timeout: 60_000 });
    expect(status()).toContain("Microwave 0.30 Hz off");
  }, 180_000);

  it("previews the fountain, no controls", async () => {
    renderWithProviders(<AtomclockPreview paused />);
    await scene();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});

/**
 * The page of the boost from Jupiter against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; Voyager 2 leaving twice as
 * fast; past the front, where it leaves slower; a probe aimed too close; Jupiter's own loss; the
 * check cases' "Set it up"; and the preview.
 *
 * Read for a reader who asked for reduced motion, so the flight stands still.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { SlingshotPage, SlingshotPreview } from "./slingshot-page";

const X = E.slingshot;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent)
    .join(" ");
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const flight = () => screen.findByRole("img", { name: X.view_flight });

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

describe("the boost from Jupiter", () => {
  it("draws the flight from both places, the speeds and the arrows, every equation explained", async () => {
    renderWithProviders(<SlingshotPage />);
    await flight();
    expect(screen.getByRole("img", { name: X.view_speed })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_trick })).toBeInTheDocument();
    // Five in the mathematical background, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(13);
    expect(screen.getByText(X.sweet.train)).toBeInTheDocument();
  });

  it("starts with Voyager 2, which leaves twice as fast as it came", async () => {
    renderWithProviders(<SlingshotPage />);
    await flight();
    expect(status()).toContain(fill(X.play.status.gained, { before: "9.7", after: "19.5" }));
    expect(screen.getByText(X.play.planet_loses)).toBeInTheDocument();
    expect(screen.getByText(fill(X.play.nearest_note, { radii: "10.1" }))).toBeInTheDocument();
  });

  it("loses speed past the front, and Jupiter gains", async () => {
    renderWithProviders(<SlingshotPage />);
    await flight();
    press(X.play.front);
    expect(sliderText(X.play.aim)).toMatch(/4\.8/);
    expect(status()).toContain(fill(X.play.status.lost, { before: "9.7", after: "5.1" }));
    expect(screen.getByText(X.play.planet_gains)).toBeInTheDocument();
    press(X.play.behind);
    expect(status()).toContain(fill(X.play.status.gained, { before: "9.7", after: "19.5" }));
  });

  it("ends in the clouds when it is aimed too close, with no speed afterwards", async () => {
    renderWithProviders(<SlingshotPage />);
    await flight();
    setSlider(X.play.aim, "0.3");
    expect(status()).toContain(X.play.status.hits);
    setSlider(X.play.aim, "0.6");
    expect(status()).not.toContain(X.play.status.hits);
  });

  it("sets up the flight that ends straight against Jupiter's way", async () => {
    renderWithProviders(<SlingshotPage />);
    await flight();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[4]));
    await waitFor(() => expect(sliderText(X.play.aim)).toMatch(/4\.81/));
    expect(status()).toContain(fill(X.play.status.lost, { before: "9.7", after: "5.1" }));
  });

  it("previews the flight, no controls", async () => {
    renderWithProviders(<SlingshotPreview paused />);
    expect(await flight()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

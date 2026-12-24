/**
 * The page of the rods on pins against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; Watt's pen on its line near
 * the middle and beside it further out; Peaucellier's on it everywhere; the pins a millimetre wrong
 * and the great circle; the check cases' "Set it up"; the preview.
 *
 * Read for a reader who asked for reduced motion, for whom the drive stands still at first.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { LinkagePage, LinkagePreview } from "./linkage-page";

const X = E.linkage;
const S = X.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent)
    .join(" ");
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const rods = () => screen.findByRole("img", { name: X.view_rods });
const off = (mm: string) => fill(S.off, { mm });
const least = fill(S.least, { mm: "0.01" });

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

describe("straight out of nothing but circles", () => {
  it("draws the rods and the trick, every equation explained, Watt's pen in its middle", async () => {
    renderWithProviders(<LinkagePage />);
    await rods();
    expect(screen.getByRole("img", { name: X.view_trick })).toBeInTheDocument();
    // Four in the mathematical background, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    expect(status()).toContain(fill(S.watt_near, { off: least }));
  });

  it("lets Watt's pen leave its line further out", async () => {
    renderWithProviders(<LinkagePage />);
    await rods();
    setSlider(X.play.turn, "20");
    expect(status()).toContain(fill(S.watt_near, { off: off("0.07") }));
    setSlider(X.play.turn, "60");
    expect(status()).toContain(fill(S.watt_far, { off: off("6.7") }));
  });

  it("keeps Peaucellier's pen on its line until the pins stand wrong", async () => {
    renderWithProviders(<LinkagePage />);
    await rods();
    pick(X.play.peaucellier);
    setSlider(X.play.turn, "90");
    expect(status()).toContain(S.line);
    setSlider(X.play.pin_cm, "10.1");
    expect(status()).toContain(fill(S.circle_far, { pins: "1", radius: "26.1", off: off("1.0") }));
    setSlider(X.play.pin_cm, "9");
    expect(status()).toContain(fill(S.circle_close, { pins: "10", radius: "2.8", off: off("9.3") }));
  });

  it("sets up the check cases, each with its linkage", async () => {
    renderWithProviders(<LinkagePage />);
    await rods();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[2]));
    await waitFor(() => expect(screen.getByRole("radio", { name: X.play.peaucellier })).toBeChecked());
    expect(sliderText(X.play.pin_cm)).toMatch(/^10\.5/);
    act(() => fireEvent.click(buttons[4]));
    await waitFor(() => expect(screen.getByRole("radio", { name: X.play.watt })).toBeChecked());
    expect(sliderText(X.play.turn)).toMatch(/^13/);
  });

  it("previews the rods, no controls", async () => {
    renderWithProviders(<LinkagePreview paused />);
    await rods();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

/**
 * The page of the silver atoms between the magnets against a mocked engine whose answer is the
 * real engine's (`src/test/experiments.ts`): the drawings, every equation explained; the atoms
 * counted with and against the arrow and in the middle; the magnet turned; the little arrows and
 * the field without a gradient; two and three magnets, up, sideways and up; the plate cleared;
 * the check cases' "Set it up"; the preview.
 *
 * Read for a reader who asked for reduced motion, so nothing flies until a button sends it.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { SpinPage, SpinPreview } from "./spin-page";

const X = E.spin;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const said = (key: keyof typeof X.play.status, values: Record<string, string> = {}) => fill(X.play.status[key], values);
const status = () => screen.getAllByRole("status").map((element) => element.textContent);
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const scene = (n: string) => screen.findByRole("img", { name: fill(X.view_scene, { n }) });
const plate = () => screen.getByRole("img", { name: X.view_plate });
const BURST = fill(X.play.burst, { atoms: "500" });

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

describe("up or down, never between", () => {
  it("draws the beam, the plate and both charts, every equation explained", async () => {
    renderWithProviders(<SpinPage />);
    await scene("1");
    for (const name of [X.view_plate, X.view_density, X.view_angle]) {
      expect(screen.getByLabelText(name)).toBeInTheDocument();
    }
    // Three in the mathematical background, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    expect(status()).toContain(said("none"));
  });

  it("finds half of the atoms with the arrow however the magnet is turned, and few in the middle", async () => {
    renderWithProviders(<SpinPage />);
    await scene("1");
    press(BURST);
    const first = said("atoms", { landed: "500", up: "265", down: "235", middle: "46" });
    await waitFor(() => expect(status()).toContain(first));
    expect(plate().querySelector("g")?.getAttribute("transform")).toContain("rotate(0)");
    setSlider(X.play.turn, "135");
    await waitFor(() => expect(status()).toContain(said("none")));
    press(BURST);
    await waitFor(() => expect(status()).toContain(first));
    expect(plate().querySelector("g")?.getAttribute("transform")).toContain("rotate(135)");
  });

  it("fills the middle with little arrows, and with everything once the gradient is gone", async () => {
    renderWithProviders(<SpinPage />);
    await scene("1");
    pick(X.play.kinds.arrows);
    press(BURST);
    const arrows = said("arrows", { landed: "500", up: "235", down: "265", middle: "180" });
    await waitFor(() => expect(status()).toContain(arrows));
    setSlider(X.play.gradient, "0");
    press(BURST);
    await waitFor(() => expect(status()).toContain(said("flat", { landed: "500" })));
    setSlider(X.play.oven, "1200");
    await waitFor(() => expect(sliderText(X.play.oven)).toMatch(/1,?200/));
  });

  it("asks up, sideways and up again, and up alone, with atoms and 1922's field", async () => {
    renderWithProviders(<SpinPage />);
    await scene("1");
    pick(X.play.kinds.arrows);
    setSlider(X.play.gradient, "0");
    pick("3");
    await scene("3");
    expect(screen.queryByRole("slider", { name: X.play.gradient })).not.toBeInTheDocument();
    expect(screen.queryByRole("radio", { name: X.play.kinds.arrows })).not.toBeInTheDocument();
    for (let i = 0; i < 6; i += 1) press(BURST);
    const chain = said("chain", { landed: "3,000", hits: "765", up: "388", down: "377" });
    await waitFor(() => expect(status()).toContain(chain));
    expect(screen.getByRole("button", { name: BURST })).toBeDisabled();
    setSlider(X.play.second_deg, "0");
    for (let i = 0; i < 6; i += 1) press(BURST);
    const alike = said("chain", { landed: "3,000", hits: "1,515", up: "1,515", down: "0" });
    await waitFor(() => expect(status()).toContain(alike));
    pick("2");
    await scene("2");
    expect(screen.queryByRole("slider", { name: X.play.third_deg })).not.toBeInTheDocument();
  });

  it("clears the plate and sends other atoms", async () => {
    renderWithProviders(<SpinPage />);
    await scene("1");
    press(BURST);
    const before = plate().querySelector("path")?.getAttribute("d");
    expect(before).toMatch(/^M/);
    press("Start again");
    await waitFor(() => expect(status()).toContain(said("none")));
    press(BURST);
    expect(plate().querySelector("path")?.getAttribute("d")).not.toBe(before);
  });

  it("sets up the check cases: the chain, the turned magnet, the little arrows", async () => {
    renderWithProviders(<SpinPage />);
    await scene("1");
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    await scene("3");
    expect(sliderText(X.play.second_deg)).toMatch(/^90\b/);
    act(() => fireEvent.click(buttons[4]));
    await scene("2");
    expect(sliderText(X.play.second_deg)).toMatch(/^60\b/);
    act(() => fireEvent.click(buttons[5]));
    await scene("1");
    expect(screen.getByRole("radio", { name: X.play.kinds.arrows })).toBeChecked();
  });

  it("previews one magnet, no controls", async () => {
    renderWithProviders(<SpinPreview paused />);
    await scene("1");
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});

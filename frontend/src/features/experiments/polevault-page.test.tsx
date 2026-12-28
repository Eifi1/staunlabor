/**
 * The pole vault, the page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the vault, the account of the
 * energy and the trick's chart, every equation explained; each ending with a setting that gives it; the pole that fits; the second vault; a
 * check case by "Set it up"; the preview.
 *
 * Most vaults are read for a reader who asked for reduced motion, for whom they go straight to the end, so no frame has to be waited for.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { PolevaultPage, PolevaultPreview } from "./polevault-page";

const X = E.polevault;
const P = X.play;
/** Hard spaces as plain ones, on both sides. */
const plain = (text: string) => text.replace(/\u00a0/g, " ");
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const scene = () => screen.findByRole("img", { name: X.view_scene });
const button = (name: string) => screen.getByRole("button", { name });
const press = (name: string) => act(() => fireEvent.click(button(name)));
const lines = () => screen.getAllByRole("status").map((region) => plain(region.textContent));
/** Whether the page's own line says so: the kit's tiles have status regions of their own. */
const says = (line: string, values: Record<string, string>) => expect(lines()).toContain(plain(fill(line, values)));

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

describe("the pole vault", () => {
  it("draws the vault, the energy and the trick's chart, every equation explained", async () => {
    renderWithProviders(<PolevaultPage />);
    await scene();
    expect(screen.getByRole("img", { name: X.view_energy })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_speed })).toBeInTheDocument();
    // Two in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(10);
    says(P.status.ready, { speed: "8.4", run: "3.60", bare: "4.61" });
  });

  it("clears the page's bar, and brings a higher one down", async () => {
    renderWithProviders(<PolevaultPage />);
    await scene();
    press(P.leap);
    says(P.status.clears, { bar: "4.50", clears: "4.67" });
    setSlider(P.bar_m, 4.8);
    says(P.status.ready, { speed: "8.4", run: "3.60", bare: "4.61" });
    press(P.leap);
    says(P.status.knocks, { bar: "4.80", clears: "4.67" });
  });

  it("throws him back with too stiff a pole, lets him hang with too soft a one, and finds the one that fits", async () => {
    renderWithProviders(<PolevaultPage />);
    await scene();
    setSlider(P.pole_pct, 108);
    press(P.leap);
    says(P.status.back, { peak: "4.99" });
    setSlider(P.pole_pct, 95);
    press(P.leap);
    says(P.status.soft, { bar: "4.50", clears: "3.47" });
    press(P.match);
    expect(sliderText(P.pole_pct)).toMatch(/^102\b/);
    press(P.leap);
    says(P.status.clears, { bar: "4.50", clears: "4.67" });
  });

  it("vaults with the record holder's run-up", async () => {
    renderWithProviders(<PolevaultPage />);
    await scene();
    expect(button(P.club)).toHaveAttribute("aria-pressed", "true");
    press(P.fast);
    expect(button(P.fast)).toHaveAttribute("aria-pressed", "true");
    expect(button(P.club)).toHaveAttribute("aria-pressed", "false");
    press(P.leap);
    says(P.status.clears, { bar: "6.20", clears: "6.22" });
  });

  it("begins with the run-up for a reader who did not ask for reduced motion", async () => {
    vi.unstubAllGlobals();
    renderWithProviders(<PolevaultPage />);
    await scene();
    press(P.leap);
    says(P.status.run, { run: "3.60" });
  });

  it("sets up the run-up of the first check", async () => {
    renderWithProviders(<PolevaultPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    says(P.status.ready, { speed: "10.0", run: "5.10", bare: "6.11" });
  });

  it("previews the vault, no controls", async () => {
    renderWithProviders(<PolevaultPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

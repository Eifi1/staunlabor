/**
 * The kernel as a boiler's page against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; the kernel cold at first, held back at 60 s and
 * popped at 183 °C after 103 s; a dry kernel that stays shut, a very dry one whose flake was not measured, a cracked one; the check
 * cases' "Set it up"; the preview.
 *
 * Read for a reader who asked for reduced motion, for whom nothing heats by itself: no frame has to be waited for.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { PopcornPage, PopcornPreview } from "./popcorn-page";

const C = E.popcorn;
const P = C.play;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const scene = () => screen.findByRole("img", { name: C.view_kernel });
const POPPED = fill(P.status.popped, { temp: "183", seconds: "103", times: "23" });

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

describe("the kernel as a boiler", () => {
  it("draws the kernel and the three charts, every equation explained, the kernel cold at first", async () => {
    renderWithProviders(<PopcornPage />);
    await scene();
    for (const name of [C.view_pressure, C.view_growth, C.view_moisture]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // Four in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    expect(await screen.findByText(P.status.cold)).toBeInTheDocument();
  });

  it("holds the steam back after a minute and pops at 183 °C after 103 s", async () => {
    renderWithProviders(<PopcornPage />);
    await scene();
    setSlider(P.seconds, 60);
    expect(await screen.findByText(P.status.holds)).toBeInTheDocument();
    press(P.skip);
    expect(await screen.findByText(POPPED)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: P.skip })).toBeDisabled();
  });

  it("leaves a kernel with 5 % of water shut in air of 200 °C, and pops it in hotter air", async () => {
    renderWithProviders(<PopcornPage />);
    await scene();
    setSlider(P.moisture, 5);
    expect(await screen.findByText(P.never)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: P.skip })).toBeDisabled();
    setSlider(P.seconds, 300);
    expect(await screen.findByText(fill(P.status.shut, { air: "200" }))).toBeInTheDocument();
    setSlider(P.air, 230);
    expect(sliderText(P.seconds)).toMatch(/^0\b/);
    press(P.skip);
    const start = P.status.popped_dry.split("{{temp}}")[0];
    expect(await screen.findByText((text) => text.startsWith(`${start}211`))).toBeInTheDocument();
  });

  it("builds up no pressure behind a cracked hull, and asks nothing of it", async () => {
    renderWithProviders(<PopcornPage />);
    await scene();
    pick(P.cracked);
    expect(await screen.findByText(P.status.cracked)).toBeInTheDocument();
    expect(screen.queryByRole("slider", { name: P.holds })).not.toBeInTheDocument();
    setSlider(P.seconds, 120);
    expect(await screen.findByText(P.status.leaks)).toBeInTheDocument();
  });

  it("sets a check case up, its water and its moment", async () => {
    renderWithProviders(<PopcornPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    expect(sliderText(P.moisture)).toMatch(/^3\.4\b/);
    expect(sliderText(P.air)).toMatch(/^180\b/);
    expect(sliderText(P.seconds)).toMatch(/^300\b/);
  });

  it("previews the kernel, without a control", async () => {
    renderWithProviders(<PopcornPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryAllByRole("button")).toHaveLength(0);
  });
});

/**
 * The floating superconductor against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the disc floating at the start, its
 * figures out and every equation explained; turned over it hangs lower and
 * bobs slower; too heavy to hang it falls off; warmed past 93 K it falls onto
 * the magnet; a push sets it bouncing; a check case's "Set it up"; the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { SuperconductorPage, SuperconductorPreview } from "./superconductor-page";
import { useTried } from "./tried";

const S = E.superconductor;
const fill = (text: string, values: Record<string, string>) =>
  Object.entries(values).reduce((out, [key, value]) => out.replace(`{{${key}}}`, value), text);
const floats = (gap: string, sag: string) => fill(S.play.status.floats, { gap, sag });
const view = () => screen.findByRole("img", { name: /^The disc / });
/** The gap the drawing's name says, mm. */
const drawnGap = async () => Number(/(\d+\.\d+) mm/.exec((await view()).getAttribute("aria-label") ?? "")![1]);

const frames = async (ms: number) => {
  await act(async () => {
    vi.advanceTimersByTime(ms);
  });
};

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("the floating superconductor", () => {
  it("floats 9.48 mm above the magnet at the start, nothing held back, every equation explained", async () => {
    renderWithProviders(<SuperconductorPage />);
    expect(await screen.findByText(floats("9.48", "0.52"))).toBeInTheDocument();
    expect(await view()).toHaveAttribute("aria-label", fill(S.view.label_above, { gap: "9.48", cooled: "10" }));
    expect(sliderText(S.play.cooling)).toMatch(/^10\.0\b/);
    expect(sliderText(S.play.mass)).toMatch(/^20\b/);
    expect(sliderText(S.play.temperature)).toMatch(/^77\.0\b/);
    // The two images' push and pull, their difference the weight, the bounce, the hold, the warming left.
    for (const figure of ["2.85", "2.66", "0.196", "23.3", "56", "16.0"]) {
      expect(screen.getAllByText(figure).length, figure).toBeGreaterThan(0);
    }
    expect(screen.queryByRole("button", { name: E.frame.show })).not.toBeInTheDocument();
    // Five in the background, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(13);
    expect(screen.getByText(S.model.rests)).toBeInTheDocument();
    expect(screen.getByText(S.sweet.numbers)).toBeInTheDocument();
  });

  it("turned over, hangs 10.71 mm below the magnet, 0.71 mm lower, and bobs at 17.1 Hz", async () => {
    renderWithProviders(<SuperconductorPage />);
    await view();
    const sides = screen.getByRole("radiogroup", { name: S.play.side });
    fireEvent.click(within(sides).getByRole("radio", { name: S.play.sides.below }));
    expect(await screen.findByText(fill(S.play.status.hangs, { gap: "10.71", sag: "0.71" }))).toBeInTheDocument();
    expect(screen.getByText("17.1")).toBeInTheDocument();
  });

  it("lets a disc heavier than the 56 g the magnet holds upside down fall off", async () => {
    renderWithProviders(<SuperconductorPage />);
    await view();
    fireEvent.click(screen.getByRole("radio", { name: S.play.sides.below }));
    setSlider(S.play.mass, "60");
    expect(await screen.findByText(fill(S.play.status.too_heavy, { most: "56" }))).toBeInTheDocument();
    expect(screen.getByRole("button", { name: S.play.push })).toBeDisabled();
  });

  it("warmed past 93 K is no superconductor and falls onto the magnet", async () => {
    vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance"] });
    renderWithProviders(<SuperconductorPage />);
    await view();
    setSlider(S.play.temperature, "95");
    expect(await screen.findByText(fill(S.play.status.warm_above, { tc: "93" }))).toBeInTheDocument();
    // 44 ms of a free fall, ten times slower.
    await frames(1000);
    expect(await drawnGap()).toBe(0);
    setSlider(S.play.temperature, "77");
    await frames(100);
    expect(await drawnGap()).toBe(9.48);
  });

  it("bounces about its rest after a push, by about a millimetre", async () => {
    vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance"] });
    renderWithProviders(<SuperconductorPage />);
    await view();
    fireEvent.click(screen.getByRole("button", { name: S.play.push }));
    const gaps: number[] = [];
    for (let i = 0; i < 40; i++) {
      await frames(16);
      gaps.push(await drawnGap());
    }
    expect(Math.min(...gaps)).toBeLessThan(9.0);
    expect(Math.max(...gaps)).toBeGreaterThan(9.9);
    await frames(20_000);
    expect(await drawnGap()).toBe(9.48);
  });

  it("sets up the heaviest disc's case upside down, and has no button for Kordyuk's own magnet", async () => {
    renderWithProviders(<SuperconductorPage />);
    await view();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(5);
    fireEvent.click(buttons[1]);
    await waitFor(() => expect(screen.getByRole("radio", { name: S.play.sides.below })).toBeChecked());
    expect(screen.getByText(fill(S.play.status.hangs, { gap: "10.71", sag: "0.71" }))).toBeInTheDocument();
  });

  it("draws the preview's disc over its magnet", async () => {
    renderWithProviders(<SuperconductorPreview paused />);
    expect(await view()).toBeInTheDocument();
  });
});

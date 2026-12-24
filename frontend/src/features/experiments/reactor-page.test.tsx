/**
 * The page of the chain reaction on a leash against a mocked engine whose answer is the
 * real engine's (`src/test/experiments.ts`): the drawings, every equation explained; the
 * rods a little out, with the latecomers, without them and with the brake of warmth; the
 * rods all the way in; the slider's edge, where the chain stops waiting; the run to both
 * of the model's ends and out of them again; the check cases' "Set it up"; the preview.
 *
 * Read for a reader who asked for reduced motion, so the chain stands until a button
 * starts it; how it runs is `played`'s, asked here directly.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { ReactorPage, ReactorPreview } from "./reactor-page";
import { opened, played, seconds, times, type Run } from "./reactor-views";
import { ended, type Chain } from "./simulate/reactor";

const R = E.reactor;
const said = (key: keyof typeof R.play.status, values: Record<string, string> = {}) =>
  Object.entries(values).reduce((text, [name, value]) => text.replace(`{{${name}}}`, value), R.play.status[key]);
const status = () => screen.getAllByRole("status").map((element) => element.textContent);
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const core = () => screen.findByRole("img", { name: R.view_scene });

/** A run in frames of a sixtieth of a second, tenfold, as the page plays it. */
function ran(run: Run, chain: Chain, time: number): Run {
  let now = run;
  for (let at = 0; at < time && !ended(now.state); at += 1 / 6) now = played(now, chain, 1 / 6);
  return now;
}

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

describe("the chain reaction on a leash", () => {
  it("draws the core, the power and the times to double, every equation explained, even at first", async () => {
    renderWithProviders(<ReactorPage />);
    const view = await core();
    for (const name of [R.view_chart, R.view_times]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // Four in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    expect(status()).toContain(said("late_even"));
    expect(view.textContent).toContain("× 1.00");
    expect(view.textContent).toContain(R.scene.waiting);
    expect(screen.getByRole("img", { name: R.view_times }).textContent).toContain(R.times.late.replace("{{s}}", "38"));
    expect(screen.getByRole("img", { name: R.view_times }).textContent).toContain(
      R.times.bare.replace("{{s}}", "0.069"),
    );
  });

  it("doubles in 38 s with the latecomers and in 0.069 s without them, the rods a little out", async () => {
    renderWithProviders(<ReactorPage />);
    const view = await core();
    press(R.play.rods_out);
    await waitFor(() => expect(status()).toContain(said("late_up", { next: "1,001.0", now: "994.5", t: "38" })));
    expect(sliderText(R.play.rods)).toMatch(/^1,?001\.0/);
    pick(R.play.modes.none);
    await waitFor(() => expect(view.textContent).not.toContain(R.scene.waiting));
    pick(R.play.modes.warm);
    await waitFor(() => expect(status()).toContain(said("warm", { power: "1.20" })));
  });

  it("says how the chain runs wherever the rods stand, near the edge with a digit more", async () => {
    renderWithProviders(<ReactorPage />);
    await core();
    pick(R.play.modes.none);
    await waitFor(() => expect(status()).toContain(said("none_even")));
    setSlider(R.play.rods, "1001");
    await waitFor(() => expect(status()).toContain(said("none_up", { next: "1,001.0", t: "0.069" })));
    setSlider(R.play.rods, "999");
    await waitFor(() => expect(status()).toContain(said("none_down", { next: "999.0", t: "0.069" })));
    pick(R.play.modes.late);
    setSlider(R.play.rods, "1006.5");
    await waitFor(() => expect(status()).toContain(said("late_up", { next: "1,006.5", now: "999.96", t: "0.16" })));
    setSlider(R.play.rods, "1006.6");
    await waitFor(() => expect(status()).toContain(said("snapped", { next: "1,006.6", now: "1,000.1", t: "0.14" })));
    setSlider(R.play.rods, "980");
    await waitFor(() => expect(status()).toContain(said("late_down", { next: "980.0", t: "57" })));
    pick(R.play.modes.warm);
    await waitFor(() => expect(status()).toContain(said("cold")));
  });

  it("runs away without the latecomers, stops there, and starts even again at a restart", async () => {
    renderWithProviders(<ReactorPage />);
    await core();
    pick(R.play.modes.none);
    press(R.play.rods_out);
    const away = R.play.status.away.split("{{t}}");
    await waitFor(() => expect(status().some((text) => text?.startsWith(away[0]))).toBe(true), { timeout: 60_000 });
    expect(status().find((text) => text?.startsWith(away[0]))).toMatch(/0\.\d+/);
    press("Start again");
    await waitFor(() => expect(status()).toContain(said("none_even")));
  }, 180_000);

  it("keeps two minutes of the chain, a sharp turn point by point", () => {
    const slow = ran(opened(), { next_per_1000: 1001, mode: "late" }, 38);
    expect(slow.state.power).toBeGreaterThan(2);
    expect(slow.state.power).toBeLessThan(3);
    expect(slow.trace.length).toBeLessThan(400);
    const away = ran(slow, { next_per_1000: 1001, mode: "none" }, 5);
    expect(ended(away.state)).toBe(true);
    expect(away.trace[away.trace.length - 1].power).toBeGreaterThanOrEqual(1000);
    const long = ran(opened(), { next_per_1000: 1000, mode: "late" }, 200);
    expect(long.trace[0].t).toBeLessThanOrEqual(long.state.t_s - 119);
    expect(long.trace[0].t).toBeGreaterThan(long.state.t_s - 121);
    expect(times(1234, "en")).toBe("1,234");
    expect(times(12.34, "en")).toBe("12.3");
    expect(times(0.0123, "en")).toBe("0.012");
    expect(seconds(4.99, "en")).toBe("5.0");
  });

  it("sets up the four cases the core can show, and only them", async () => {
    renderWithProviders(<ReactorPage />);
    await core();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(4);
    act(() => fireEvent.click(buttons[2]));
    await waitFor(() => expect(sliderText(R.play.rods)).toMatch(/^980\.0/));
    act(() => fireEvent.click(buttons[3]));
    await waitFor(() => expect(status()).toContain(said("warm", { power: "1.20" })));
  });

  it("previews the core at work, no controls", async () => {
    renderWithProviders(<ReactorPreview paused />);
    expect(await core()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

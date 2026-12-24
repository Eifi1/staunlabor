/**
 * The page of the compass without a magnet against a mocked engine whose defaults are the real engine's
 * (`src/test/experiments.ts`): the views, every equation explained; the axle at rest in the north; a ship and
 * an airliner that turn it aside; a flight west that turns it round; the pole; no damping; the check cases'
 * "Set it up"; the run; and the preview.
 *
 * But for the run the page is read for a reader who asked for reduced motion, for whom every change shows at
 * once where the axle is a minute later.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { GyrocompassPage, GyrocompassPreview } from "./gyrocompass-page";
import { motionKey } from "./gyrocompass-views";
import { advance, begin, figures, off, type Setup } from "./simulate/gyrocompass";
import { useTried } from "./tried";

const G = E.gyrocompass;
const STATUS = G.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const scene = () => screen.findByRole("img", { name: G.view_scene });
/** One of the page's status lines says it (the notice that nobody has checked it is one too). */
const says = (...lines: string[]) =>
  waitFor(() => expect(screen.getAllByRole("status").map((status) => status.textContent)).toContain(lines.join(" ")));

function reduceMotion(reduced: boolean) {
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: reduced && query === "(prefers-reduced-motion: reduce)",
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  }));
}

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
  reduceMotion(true);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("the compass without a magnet", () => {
  it("draws the wheel, its course and the three turns, every equation explained, and rests in the north", async () => {
    renderWithProviders(<GyrocompassPage />);
    await scene();
    for (const name of [G.view_chart, G.view_turns]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // Four in the background, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    await says(STATUS.stands, STATUS.north);
    expect(screen.queryByTestId("course")).not.toBeInTheDocument();
  });

  it("is turned aside by a ship a little, by an airliner far", async () => {
    renderWithProviders(<GyrocompassPage />);
    await scene();
    setSlider(G.play.speed, "37");
    await says(STATUS.stands, fill(STATUS.west, { n: "1.9" }));
    expect(screen.getByTestId("course")).toBeInTheDocument();
    setSlider(G.play.speed, "900");
    await says(STATUS.stands, fill(STATUS.west, { n: "38.3" }));
    setSlider(G.play.course, "180");
    await says(STATUS.stands, fill(STATUS.east, { n: "38.3" }));
  });

  it("points south for whoever outruns the ground to the west", async () => {
    renderWithProviders(<GyrocompassPage />);
    await scene();
    setSlider(G.play.course, "270");
    await says(STATUS.stands, STATUS.north);
    setSlider(G.play.speed, "2000");
    await waitFor(() =>
      expect(screen.getAllByRole("status").some((s) => s.textContent?.includes(STATUS.south))).toBe(true),
    );
  });

  it("finds nothing at the pole, and never rests without damping", async () => {
    renderWithProviders(<GyrocompassPage />);
    await scene();
    setSlider(G.play.latitude, "90");
    await says(STATUS.pole, STATUS.nothing);
    expect(screen.queryByTestId("rest")).not.toBeInTheDocument();
    setSlider(G.play.latitude, "47");
    setSlider(G.play.damping, "0");
    setSlider(G.play.start, "120");
    await says(STATUS.forever, STATUS.north);
    expect(screen.getByText(G.play.settled_never)).toBeInTheDocument();
  });

  it("calls the axle at rest only when it no longer swings out, however slowly it swings", () => {
    const still: Setup = {
      latitude_deg: 80,
      spin_rpm: 1000,
      damping_per_s: 0,
      start_deg: 5,
      speed_kmh: 0,
      course_deg: 0,
    };
    const stoodAt = (s: Setup) => {
      const shown = figures(s);
      let now = begin(s);
      let stood: number | null = null;
      let after = 0;
      for (let i = 1; i <= 3000; i++) {
        now = advance(s, now, 0.1);
        if (motionKey(s, shown, now) === "stands") stood ??= i / 10;
        if (stood !== null) after = Math.max(after, Math.abs(off(now.heading_deg)));
      }
      return { stood, after };
    };
    expect(stoodAt(still).stood).toBeNull();
    expect(stoodAt({ ...still, latitude_deg: 89, start_deg: 15 }).stood).toBeNull();
    // It leaves the last degree for good at 191.6 s, and a moment later its energy no longer reaches that far.
    const calm = stoodAt({ ...still, latitude_deg: 85, damping_per_s: 0.05, start_deg: 90 });
    expect(calm.stood).toBeGreaterThan(191.6);
    expect(calm.stood).toBeLessThan(210);
    expect(calm.after).toBeLessThan(1.001);
    // Let go exactly at its rest it does stand, damping or none.
    expect(stoodAt({ ...still, start_deg: 0 }).stood).toBe(0.1);
  });

  it("sets up the ship at 60 degrees", async () => {
    renderWithProviders(<GyrocompassPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[2]));
    await waitFor(() => expect(sliderText(G.play.latitude)).toMatch(/^60/));
    await says(STATUS.stands, fill(STATUS.west, { n: "2.5" }));
  });

  it("swings by itself where motion is welcome", async () => {
    reduceMotion(false);
    renderWithProviders(<GyrocompassPage />);
    await scene();
    const axle = () => screen.getByTestId("axle").getAttribute("transform");
    const first = axle();
    await waitFor(() => expect(axle()).not.toBe(first), { timeout: 60_000 });
    await says(STATUS.swings, STATUS.north);
  }, 180_000);

  it("previews the wheel, no controls", async () => {
    renderWithProviders(<GyrocompassPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

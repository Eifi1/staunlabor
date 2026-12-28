/**
 * The hoop that comes back, the page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the
 * drawing, the two charts, every equation explained; the lines of the status with a setting that gives each; the disc and the ball; a
 * check case by "Set it up"; the start of the run; the preview.
 *
 * The throw is mostly read for a reader who asked for reduced motion, for whom it goes straight to its end, so no frame has to be
 * waited for. The sentences on the way (sliding, rolling back) are left to the eye: they hang on the clock.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { BackspinhoopPage, BackspinhoopPreview } from "./backspinhoop-page";

const X = E.backspinhoop;
const P = X.play;
/** Hard spaces as plain ones, and the room before a running number left out, on both sides. */
const plain = (text: string) => text.replace(/[\u2007\u202f]/g, "").replace(/\u00a0/g, " ");
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const scene = () => screen.findByRole("img", { name: X.view_scene });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
/** Whether the page's own line says so: the kit's tiles have status regions of their own. */
const says = (line: string, values: Record<string, string> = {}) =>
  expect(screen.getAllByRole("status").map((region) => plain(region.textContent))).toContain(plain(fill(line, values)));

function motion(reduced: boolean) {
  // jsdom has no matchMedia; here it answers as the browser of a reader who did or did not ask for reduced motion.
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
  mockExperiments();
  motion(true);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("the hoop that comes back", () => {
  it("draws the hoop, the speeds and the ways, every equation explained, and waits", async () => {
    renderWithProviders(<BackspinhoopPage />);
    await scene();
    expect(screen.getByRole("img", { name: X.view_speed })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_ways })).toBeInTheDocument();
    // Five in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    says(P.status.ready, { v: "3.0", n: "2.0" });
  });

  it("brings the hoop home, on a rougher floor sooner and at the same speed", async () => {
    renderWithProviders(<BackspinhoopPage />);
    await scene();
    press(P.throw);
    says(P.status.home, { time: "2.70", out: "1.53", v: "1.01" });
    setSlider(P.friction, 0.6);
    says(P.status.ready, { v: "3.0", n: "2.0" });
    press(P.throw);
    says(P.status.home, { time: "1.35", out: "0.76", v: "1.01" });
  });

  it("lets the disc and the ball roll on after the same throw", async () => {
    renderWithProviders(<BackspinhoopPage />);
    await scene();
    pick(P.disc);
    press(P.throw);
    says(P.status.on, { v: "0.32", n: "2.39" });
    pick(P.ball);
    press(P.throw);
    says(P.status.on, { v: "0.71", n: "2.98" });
  });

  it("is home still slipping with four turns a second, and creeps with hardly enough", async () => {
    renderWithProviders(<BackspinhoopPage />);
    await scene();
    setSlider(P.spin_per_s, 4);
    press(P.throw);
    says(P.status.home_slipping, { time: "2.04", v: "3.0" });
    setSlider(P.spin_per_s, 1.2);
    press(P.throw);
    says(P.status.slow, { v: "0.01", time: "193" });
  });

  it("says what comes without a throw, and without anything", async () => {
    renderWithProviders(<BackspinhoopPage />);
    await scene();
    setSlider(P.speed_m_s, 0);
    says(P.status.ready_down, { n: "2.0" });
    press(P.throw);
    says(P.status.behind, { v: "2.51" });
    setSlider(P.spin_per_s, 0);
    says(P.status.nothing);
  });

  it("sets up the ball of the check cases", async () => {
    renderWithProviders(<BackspinhoopPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    expect(screen.getByRole("radio", { name: P.ball })).toBeChecked();
    expect(sliderText(P.speed_m_s)).toMatch(/^3(\.0)?\b/);
    press(P.throw);
    says(P.status.on, { v: "0.71", n: "2.98" });
  });

  it("begins to slide out when it moves", async () => {
    motion(false);
    renderWithProviders(<BackspinhoopPage />);
    await scene();
    press(P.throw);
    says(P.status.out, { v: "3.0", w: "5.0" });
  });

  it("previews the hoop, no controls", async () => {
    renderWithProviders(<BackspinhoopPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

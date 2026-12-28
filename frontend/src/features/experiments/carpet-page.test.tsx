/**
 * The carpet that gets faster and faster, the page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`):
 * the drawings, every equation explained; every line of the status with a setting that gives it; the three tries' buttons; a check case
 * by "Set it up"; the run begun; the preview.
 *
 * The nudge is mostly given for a reader who asked for reduced motion, for whom it goes straight to its end, so no frame has to be
 * waited for.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { CarpetPage, CarpetPreview } from "./carpet-page";

const X = E.carpet;
const P = X.play;
/** Hard spaces as plain ones, on both sides. */
const plain = (text: string) => text.replace(/\u00a0/g, " ");
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const scene = () => screen.findByRole("img", { name: X.view_scene });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
/** Whether the page's own line says so: the kit's tiles have status regions of their own. The room kept before a number is left out. */
const says = (line: string, values: Record<string, string> = {}) =>
  expect(
    screen.getAllByRole("status").map((region) => plain(region.textContent).replace(/[\u2007\u202f]/g, "")),
  ).toContain(plain(fill(line, values)));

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

describe("the carpet that gets faster and faster", () => {
  it("draws the roll, its speed and the trick, every equation explained, and waits", async () => {
    renderWithProviders(<CarpetPage />);
    await scene();
    expect(screen.getByRole("img", { name: X.view_speed })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_shares })).toBeInTheDocument();
    // Six in the model, two in how it is computed, five check cases.
    expect(legends()).toHaveLength(13);
    says(P.status.ready, { length: "5.0", r: "12.6" });
  });

  it("unrolls to where the model ends", async () => {
    renderWithProviders(<CarpetPage />);
    await scene();
    press(P.nudge);
    says(P.status.done, { time: "4.1", v: "16.6" });
    setSlider(P.nudge_m_s, 1);
    says(P.status.ready, { length: "5.0", r: "12.6" });
  });

  it("stops against a resistance, stays without a nudge, and gets through if nudged harder", async () => {
    renderWithProviders(<CarpetPage />);
    await scene();
    press(P.tries.braked);
    press(P.nudge);
    says(P.status.stopped, { time: "4.7", laid: "0.7", least: "0.41" });
    setSlider(P.nudge_m_s, 0);
    press(P.nudge);
    says(P.status.stays, { least: "0.41" });
    press(P.tries.harder);
    press(P.nudge);
    says(P.status.done, { time: "9.3", v: "6.5" });
    press(P.tries.free);
    press(P.nudge);
    says(P.status.done, { time: "4.1", v: "16.6" });
  });

  it("sets up the examination question at half the radius", async () => {
    renderWithProviders(<CarpetPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(5);
    act(() => fireEvent.click(buttons[0]));
    expect(sliderText(P.nudge_m_s)).toMatch(/^0/);
    // 3.75 m lie, and the formatter rounds the half up.
    says(P.status.running, { laid: "3.8", r: "6.3", v: "2.4" });
  });

  it("begins with the whole roll when it moves", async () => {
    motion(false);
    renderWithProviders(<CarpetPage />);
    await scene();
    press(P.nudge);
    says(P.status.running, { laid: "0.0", r: "12.6", v: "0.3" });
  });

  it("previews the carpet, no controls", async () => {
    renderWithProviders(<CarpetPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

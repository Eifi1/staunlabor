/**
 * The light weight holds up the heavy one, the page against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the pulleys, the three charts, every equation explained; every way the run ends with a setting that gives
 * it; the starts' buttons; a check case by "Set it up"; the run as it moves; the preview.
 *
 * The letting go is mostly read for a reader who asked for reduced motion, for whom it goes straight to its end, so no frame has to be
 * waited for.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { SwingingmassesPage, SwingingmassesPreview } from "./swingingmasses-page";

const X = E.swingingmasses;
const P = X.play;
/** Hard spaces as plain ones, on both sides. */
const plain = (text: string) => text.replace(/\u00a0/g, " ");
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const scene = () => screen.findByRole("img", { name: X.view_scene });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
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

describe("the light weight holds up the heavy one", () => {
  it("draws the pulleys, the height and the trick's two charts, every equation explained, and waits", async () => {
    renderWithProviders(<SwingingmassesPage />);
    await scene();
    for (const name of [X.view_height, X.view_pull, X.view_balance]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // Four in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    says(P.status.ready);
  });

  it("lets go, and the heavy weight is still up; hanging only, it falls", async () => {
    renderWithProviders(<SwingingmassesPage />);
    await scene();
    press(P.release);
    says(P.status.time, { time: "15" });
    press(P.starts.hanging);
    says(P.status.ready);
    press(P.release);
    says(P.status.pulley, { time: "0.6" });
  });

  it("pulls a weight hardly heavier up to its pulley, and is itself pulled in by one four times as heavy", async () => {
    renderWithProviders(<SwingingmassesPage />);
    await scene();
    setSlider(P.heavy_g, 120);
    press(P.release);
    says(P.status.top, { time: "1.3" });
    setSlider(P.heavy_g, 400);
    says(P.status.ready);
    press(P.release);
    says(P.status.pulley, { time: "2.3" });
  });

  it("sets the starts and a check case", async () => {
    renderWithProviders(<SwingingmassesPage />);
    await scene();
    press(P.starts.loops);
    expect(sliderText(P.heavy_g)).toMatch(/^239\.4\b/);
    press(P.starts.side);
    expect(sliderText(P.heavy_g)).toMatch(/^160\b/);
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    expect(sliderText(P.heavy_g)).toMatch(/^166\.5\b/);
    says(P.status.ready);
  });

  it("begins at rest when it moves", async () => {
    motion(false);
    renderWithProviders(<SwingingmassesPage />);
    await scene();
    press(P.release);
    says(P.status.ready);
  });

  it("previews the pulleys, no controls", async () => {
    renderWithProviders(<SwingingmassesPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

/**
 * The diabolo stays level, the page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the spool, the
 * view from above, the chart, every equation explained; the four examples and what the page says of each; a play that ended waits at
 * its start once a slider is moved; a check case by "Set it up"; the run begun and paused; the preview.
 *
 * Most is read for a reader who asked for reduced motion, for whom each run goes two seconds on at once, so no frame has to be waited for.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { DiaboloPage, DiaboloPreview } from "./diabolo-page";

const X = E.diabolo;
const P = X.play;
/** Hard spaces as plain ones, on both sides. */
const plain = (text: string) => text.replace(/\u00a0/g, " ");
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const scene = () => screen.findByRole("img", { name: X.view_scene });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
/** Whether the page's own line says so: the kit's tiles have status regions of their own. */
const says = (line: string) =>
  expect(screen.getAllByRole("status").map((region) => plain(region.textContent))).toContain(plain(line));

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

describe("the diabolo stays level", () => {
  it("draws the spool, the view from above and the chart, every equation explained, and waits", async () => {
    renderWithProviders(<DiaboloPage />);
    await scene();
    expect(screen.getByRole("img", { name: X.view_top })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_rate })).toBeInTheDocument();
    // Four in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    says(fill(P.status.ready_right, { rpm: "400" }));
  });

  it("tips without spin and swings round with it", async () => {
    renderWithProviders(<DiaboloPage />);
    await scene();
    press(P.examples.still);
    says(fill(P.status.fell, { s: "0.7" }));
    press(P.examples.beside);
    says(`${P.status.level} ${fill(P.status.left, { turn: "23" })}`);
  });

  it("tips by the stick, which sets a tilted one straight", async () => {
    renderWithProviders(<DiaboloPage />);
    await scene();
    press(P.examples.stick);
    says(`${fill(P.status.down, { tilt: "11" })} ${fill(P.status.right, { turn: "5" })}`);
    press(P.examples.level);
    says(`${fill(P.status.up, { tilt: "12" })} ${fill(P.status.left, { turn: "13" })}`);
    // The stick moves while the spool runs: it stays where it is.
    setSlider(P.back_cm, 20);
    says(`${fill(P.status.up, { tilt: "12" })} ${fill(P.status.left, { turn: "13" })}`);
  });

  it("waits at the start again once a slider moves after the end", async () => {
    renderWithProviders(<DiaboloPage />);
    await scene();
    press(P.examples.still);
    setSlider(P.off_mm, 1);
    says(P.status.ready_still);
    setSlider(P.spin_rpm, -400);
    says(fill(P.status.ready_left, { rpm: "400" }));
  });

  it("sets up the book's rule for the right hand", async () => {
    renderWithProviders(<DiaboloPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    expect(sliderText(P.back_cm)).toMatch(/^20\b/);
    expect(sliderText(P.tilt_deg)).toMatch(/^12\b/);
    says(fill(P.status.ready_right, { rpm: "400" }));
  });

  it("begins at the start when it moves", async () => {
    motion(false);
    renderWithProviders(<DiaboloPage />);
    await scene();
    press(P.examples.still);
    says(P.status.ready_still);
  });

  it("previews the spool, no controls", async () => {
    renderWithProviders(<DiaboloPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

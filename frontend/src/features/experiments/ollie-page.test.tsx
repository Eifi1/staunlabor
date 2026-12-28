/**
 * The board that sticks to the feet, the page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the
 * jump, the two heights and the trick's chart, every equation explained; every status line with a setting that gives it; a check case by
 * "Set it up"; the preview.
 *
 * Most jumps are read for a reader who asked for reduced motion, for whom they go straight to the moment the board is level, so no frame has
 * to be waited for.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { OlliePage, OlliePreview } from "./ollie-page";

const X = E.ollie;
const P = X.play;
/** Hard spaces as plain ones, on both sides. */
const plain = (text: string) => text.replace(/\u00a0/g, " ");
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const scene = () => screen.findByRole("img", { name: X.view_scene });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const lines = () => screen.getAllByRole("status").map((region) => plain(region.textContent));
/** Whether the page's own line says so: the kit's tiles have status regions of their own. */
const says = (line: string, values: Record<string, string> = {}) =>
  expect(lines()).toContain(plain(fill(line, values)));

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

describe("the board that sticks to the feet", () => {
  it("draws the jump, the two heights and the trick, every equation explained", async () => {
    renderWithProviders(<OlliePage />);
    await scene();
    expect(screen.getByRole("img", { name: X.view_heights })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_trick })).toBeInTheDocument();
    // Three in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    says(P.status.ready);
  });

  it("levels the page's board under the rider's feet", async () => {
    renderWithProviders(<OlliePage />);
    await scene();
    press(P.jump);
    says(P.status.fits, { t: "0.26", height: "45", legs: "82" });
    // Another setting is another jump: not begun yet.
    setSlider(P.grip, 0);
    says(P.status.ready);
    press(P.jump);
    says(P.status.fits, { t: "0.26", height: "32", legs: "95" });
  });

  it("says when the legs do not fit, and when the rider is down first", async () => {
    renderWithProviders(<OlliePage />);
    await scene();
    setSlider(P.tail_m_s, 3.5);
    press(P.jump);
    says(P.status.tight, { t: "0.31", height: "94", legs: "29" });
    setSlider(P.tail_m_s, 1);
    press(P.jump);
    says(P.status.far, { t: "0.21", height: "10", legs: "119" });
    setSlider(P.tail_m_s, 2.3);
    setSlider(P.jump_m, 5);
    press(P.jump);
    says(P.status.late, { t: "0.26", height: "45" });
  });

  it("does not level the board with a foot that presses too gently or not at all", async () => {
    renderWithProviders(<OlliePage />);
    await scene();
    setSlider(P.foot_n, 5);
    press(P.jump);
    expect(lines().some((line) => line.startsWith("Back on the ground after 0.60 s"))).toBe(true);
    setSlider(P.foot_n, 0);
    press(P.jump);
    says(P.status.untouched, { t: "0.52", tilt: "121" });
  });

  it("begins with the run-up to the strike", async () => {
    // A reader who did not ask for reduced motion: the jump runs.
    vi.unstubAllGlobals();
    renderWithProviders(<OlliePage />);
    await scene();
    press(P.jump);
    says(P.status.popping);
  });

  it("sets up the study's strike, too high for the legs", async () => {
    renderWithProviders(<OlliePage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    says(P.status.ready);
    press(P.jump);
    says(P.status.tight, { t: "0.33", height: "116", legs: "14" });
  });

  it("previews the jump, no controls", async () => {
    renderWithProviders(<OlliePreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

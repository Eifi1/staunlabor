/**
 * The lasso that lies flat in the air, the page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the
 * lasso, the two charts, every equation explained; every line of the status with a setting that gives it; the two starts' buttons; the
 * hand's speed changed on the way; a check case by "Set it up"; the run, begun; the preview.
 *
 * The spinning is mostly read for a reader who asked for reduced motion, for whom it goes straight to its end, so no frame has to be
 * waited for.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { TrickropingPage, TrickropingPreview } from "./trickroping-page";

const X = E.trickroping;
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

describe("the lasso that lies flat in the air", () => {
  it("draws the lasso, the map and the trick, every equation explained, and waits", async () => {
    renderWithProviders(<TrickropingPage />);
    await scene();
    expect(screen.getByRole("img", { name: X.view_map })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_pull })).toBeInTheDocument();
    // Five in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    says(P.status.ready, { share: "60" });
  });

  it("opens a loop that is large enough, and lets a small one fall shut", async () => {
    renderWithProviders(<TrickropingPage />);
    await scene();
    press(P.begin);
    says(P.status.open, { share: "81", across: "1.19", angle: "43" });
    press(P.starts.small);
    says(P.status.ready, { share: "45" });
    press(P.begin);
    says(P.status.shut_small, { edge: "56.2" });
    press(P.starts.large);
    press(P.begin);
    says(P.status.open, { share: "81", across: "1.19", angle: "43" });
  });

  it("follows the hand's speed while the loop is open, down to where none holds", async () => {
    renderWithProviders(<TrickropingPage />);
    await scene();
    press(P.begin);
    setSlider(P.hand_hz, 2.5);
    says(P.status.open, { share: "85", across: "1.24", angle: "63" });
    setSlider(P.hand_hz, 1.8);
    says(P.status.shut_slow, { least: "1.86" });
  });

  it("holds the loop with a heavier rope as with a light one, and lays another length out afresh", async () => {
    renderWithProviders(<TrickropingPage />);
    await scene();
    press(P.begin);
    setSlider(P.gram_per_m, 150);
    says(P.status.open, { share: "81", across: "1.19", angle: "43" });
    setSlider(P.rope_m, 8);
    says(P.status.ready, { share: "60" });
  });

  it("sets up the check at 1.9 turns a second", async () => {
    renderWithProviders(<TrickropingPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[4]));
    expect(sliderText(P.hand_hz)).toMatch(/^1\.9/);
    press(P.begin);
    says(P.status.open, { share: "78", across: "1.14", angle: "34" });
  });

  it("begins with the loop as it was laid out when it moves", async () => {
    motion(false);
    renderWithProviders(<TrickropingPage />);
    await scene();
    press(P.begin);
    says(P.status.grows, { share: "60" });
  });

  it("previews the lasso, no controls", async () => {
    renderWithProviders(<TrickropingPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

/**
 * Running until the ball rises evenly, the page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the
 * throw, the image's chart and the trick's, every equation explained; the status before a throw and at its end with settings that give each
 * line; the runners and the balls; a check case by "Set it up"; the preview.
 *
 * The throws are read for a reader who asked for reduced motion, for whom they go straight to the end, so no frame has to be waited for.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { OutfielderPage, OutfielderPreview } from "./outfielder-page";

const X = E.outfielder;
const P = X.play;
/** Hard spaces as plain ones, on both sides. */
const plain = (text: string) => text.replace(/\u00a0/g, " ");
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const scene = () => screen.findByRole("img", { name: X.view_scene });
const button = (name: string) => screen.getByRole("button", { name });
const press = (name: string) => act(() => fireEvent.click(button(name)));
/** Whether the page's own line says so: the kit's tiles have status regions of their own. */
const says = (line: string, values: Record<string, string> = {}) =>
  expect(screen.getAllByRole("status").map((region) => plain(region.textContent))).toContain(plain(fill(line, values)));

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

describe("running until the ball rises evenly", () => {
  it("draws the throw, the image and the trick, every equation explained", async () => {
    renderWithProviders(<OutfielderPage />);
    await scene();
    expect(screen.getByRole("img", { name: X.view_image })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_trick })).toBeInTheDocument();
    // Three in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    says(P.status.ready);
    expect(button(P.runners.rule)).toHaveAttribute("aria-pressed", "true");
  });

  it("catches all three balls by the rule, forwards, all but standing and backwards", async () => {
    renderWithProviders(<OutfielderPage />);
    await scene();
    press(P.throw);
    says(P.status.caught_forward, { t: "3.0", v: "2.6" });
    press(P.balls.right);
    says(P.status.ready);
    press(P.throw);
    says(P.status.caught_forward, { t: "3.2", v: "0.4" });
    press(P.balls.over);
    press(P.throw);
    says(P.status.caught_back, { t: "3.4", v: "1.4" });
  });

  it("misses the short ball with a held angle, by reckoning and standing still", async () => {
    renderWithProviders(<OutfielderPage />);
    await scene();
    press(P.runners.angle);
    press(P.throw);
    says(P.status.front, { t: "3.0", miss: "11.9" });
    press(P.runners.parabola);
    press(P.throw);
    says(P.status.front, { t: "3.0", miss: "4.9" });
    press(P.runners.stand);
    press(P.throw);
    says(P.status.front, { t: "3.0", miss: "4.9" });
    press(P.balls.over);
    press(P.throw);
    says(P.status.behind, { t: "3.4", miss: "5.0" });
    press(P.balls.right);
    press(P.throw);
    says(P.status.caught_still, { t: "3.2" });
  });

  it("puts the ball back when a slider moves, and the reckoner is right without air", async () => {
    renderWithProviders(<OutfielderPage />);
    await scene();
    press(P.runners.parabola);
    press(P.throw);
    setSlider(P.drag_per_m, 0);
    says(P.status.ready);
    press(P.throw);
    says(P.status.caught_still, { t: "3.2" });
  });

  it("sets up the ball without air", async () => {
    renderWithProviders(<OutfielderPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    expect(sliderText(P.angle_deg)).toMatch(/^64\b/);
    expect(sliderText(P.drag_per_m)).toMatch(/^0(\.0+)?\b/);
  });

  it("previews the throw, no controls", async () => {
    renderWithProviders(<OutfielderPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

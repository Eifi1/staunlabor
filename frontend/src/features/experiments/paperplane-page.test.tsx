/**
 * The paper plane and its nose weight, the page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`):
 * the three drawings, every equation explained; the status in the hand and after each kind of flight, with a setting that gives it; a
 * check case's "Set it up"; the preview.
 *
 * Most throws are read for a reader who asked for reduced motion, for whom the plane has landed at once: no frame has to be waited for.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { PaperplanePage, PaperplanePreview } from "./paperplane-page";

const X = E.paperplane;
const P = X.play;
/** Hard spaces as plain ones, on both sides. */
const plain = (text: string) => text.replace(/\u00a0/g, " ");
const fill = (line: string, values: Record<string, string> = {}) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const scene = () => screen.findByRole("img", { name: X.view_scene });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
/** Whether the page's own line says so: the kit's tiles have status regions of their own. */
const says = (line: string) =>
  expect(screen.getAllByRole("status").map((region) => plain(region.textContent))).toContain(plain(line));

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

describe("the paper plane and its nose weight", () => {
  it("draws the throw, the strip and the trick, every equation explained, and waits in the hand", async () => {
    renderWithProviders(<PaperplanePage />);
    await scene();
    expect(screen.getByRole("img", { name: X.view_wing })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_trick })).toBeInTheDocument();
    // Four in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    says(fill(P.status.ready, { mass: "27" }));
  });

  it("glides with half a gram, and is in the hand again after a change", async () => {
    renderWithProviders(<PaperplanePage />);
    await scene();
    press(P.throw);
    says(`${P.status.glide} ${fill(P.status.before, { time: "4.3", reach: "7.7" })}`);
    setSlider(P.speed_m_s, 3);
    says(fill(P.status.ready, { mass: "27" }));
    press(P.throw);
    says(`${P.status.over} ${fill(P.status.behind, { time: "4.3", reach: "5.6" })}`);
  });

  it("tumbles without a clip, dives with too much, and loops when thrown hard", async () => {
    renderWithProviders(<PaperplanePage />);
    await scene();
    press(P.throws.bare);
    says(`${fill(P.status.tumble, { turns: "11" })} ${fill(P.status.before, { time: "4.4", reach: "3.6" })}`);
    press(P.throws.heavy);
    says(`${P.status.dive} ${fill(P.status.before, { time: "0.7", reach: "0.7" })}`);
    press(P.throws.loop);
    says(`${fill(P.status.tumble, { turns: "1" })} ${fill(P.status.before, { time: "5.0", reach: "8.1" })}`);
    expect(sliderText(P.speed_m_s)).toMatch(/^5(\.0)?\b/);
  });

  it("bucks with a clip that is a little too light", async () => {
    renderWithProviders(<PaperplanePage />);
    await scene();
    setSlider(P.clip_g, 0.35);
    press(P.throw);
    says(`${fill(P.status.stall, { angle: "16" })} ${fill(P.status.before, { time: "5.1", reach: "7.6" })}`);
  });

  it("sets up the check of the dive", async () => {
    renderWithProviders(<PaperplanePage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    expect(sliderText(P.clip_g)).toMatch(/^1(\.0+)?\b/);
    says(fill(P.status.ready, { mass: "19" }));
  });

  it("previews the glide, no controls", async () => {
    renderWithProviders(<PaperplanePreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

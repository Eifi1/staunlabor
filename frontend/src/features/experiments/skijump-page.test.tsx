/**
 * The ski jump, the page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the hill, the touchdown near
 * to and the trick's chart, every equation explained; the status lines on the table, in the air and at every kind of landing; the other
 * ground; a check case by "Set it up"; the preview.
 *
 * Most jumps are read for a reader who asked for reduced motion, for whom they go straight to the landing, so no frame has to be waited for.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { SkijumpPage, SkijumpPreview } from "./skijump-page";
import { momentAt } from "./skijump-way";
import { track } from "./simulate/skijump";

const X = E.skijump;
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
/** One of a toggle group's options. */
const choose = (label: string) => act(() => fireEvent.click(screen.getByRole("radio", { name: label })));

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

describe("the ski jump", () => {
  it("draws the hill, the touchdown and the trick, every equation explained", async () => {
    renderWithProviders(<SkijumpPage />);
    await scene();
    expect(screen.getByRole("img", { name: X.view_close })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_trick })).toBeInTheDocument();
    // Two in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(10);
    says(P.status.ready, { v: "97.2" });
  });

  it("lands softly on the hill and hard on level ground, without a second flight", async () => {
    renderWithProviders(<SkijumpPage />);
    await scene();
    press(P.leap);
    says(P.status.area, { w: "123", into: "4.1", h: "0.87" });
    choose(P.surfaces.own);
    says(P.status.level, { w: "123", into: "20.8", h: "22.0" });
    setSlider(P.ground_deg, 30);
    says(P.status.own, { w: "123", slope: "30", into: "6.2", h: "1.98" });
  });

  it("says where on the hill he comes down", async () => {
    renderWithProviders(<SkijumpPage />);
    await scene();
    setSlider(P.speed_m_s, 90);
    says(P.status.ready, { v: "90.0" });
    press(P.leap);
    says(P.status.early, { w: "69", into: "2.2", h: "0.24" });
    setSlider(P.speed_m_s, 102);
    press(P.leap);
    says(P.status.beyond, { w: "145", into: "7.7", h: "3.06" });
  });

  it("falls short without air", async () => {
    renderWithProviders(<SkijumpPage />);
    await scene();
    choose(P.flyers.none);
    press(P.leap);
    says(P.status.early, { w: "44", into: "4.0", h: "0.80" });
  });

  it("sets up a check case", async () => {
    renderWithProviders(<SkijumpPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    says(P.status.ready, { v: "100.0" });
    expect(sliderText(P.speed_m_s)).toMatch(/^100/);
    press(P.leap);
    says(P.status.area, { w: "137", into: "5.6", h: "1.59" });
  });

  it("finds the jumper between two steps, at the start and at the end", () => {
    const way = track({ speed_m_s: 27, flyer: "second", surface: "hill", ground_deg: 0 });
    expect(momentAt(way, 0)).toBe(way[0]);
    expect(momentAt(way, 99)).toBe(way[way.length - 1]);
    expect(momentAt(way, 0.03).x_m).toBeCloseTo((way[1].x_m + way[2].x_m) / 2, 9);
  });

  it("previews the jump, no controls", async () => {
    renderWithProviders(<SkijumpPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

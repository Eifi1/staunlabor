/**
 * The web that swallows an impact, the page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the web,
 * the two charts, every equation explained; the catch, the tear and the thread like rubber; a check case by "Set it up"; the preview.
 *
 * The catch is read for a reader who asked for reduced motion, for whom it goes straight to its end, so no frame has to be waited for.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { SpidersilkPage, SpidersilkPreview } from "./spidersilk-page";

const X = E.spidersilk;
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

describe("the web that swallows an impact", () => {
  it("draws the web and the two charts, every equation explained", async () => {
    renderWithProviders(<SpidersilkPage />);
    await scene();
    expect(screen.getByRole("img", { name: X.view_chart })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_trick })).toBeInTheDocument();
    // Four in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    says(P.status.ready, { energy: "182", capacity: "371" });
  });

  it("catches the insect with one thread", async () => {
    renderWithProviders(<SpidersilkPage />);
    await scene();
    press(P.fly);
    says(P.status.caught, { pulls: "7", most: "5.9" });
  });

  it("tears under a heavy insect, and holds it with two threads", async () => {
    renderWithProviders(<SpidersilkPage />);
    await scene();
    press(P.places.heavy);
    expect(sliderText(P.mass_mg)).toMatch(/^300/);
    says(P.status.ready, { energy: "600", capacity: "371" });
    press(P.fly);
    says(P.status.torn, { most: "7.1", v: "1.24", needed: "2" });
    press(P.places.two);
    press(P.fly);
    says(P.status.caught, { pulls: "7", most: "6.7" });
  });

  it("needs ninety pulls with a thread like rubber, and forgets the last catch when a slider moves", async () => {
    renderWithProviders(<SpidersilkPage />);
    await scene();
    press(P.places.rubber);
    press(P.fly);
    says(P.status.caught, { pulls: "90", most: "5.9" });
    setSlider(P.threads, 2);
    says(P.status.ready, { energy: "182", capacity: "742" });
  });

  it("sets up the check case with the heaviest insect", async () => {
    renderWithProviders(<SpidersilkPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[2]));
    expect(sliderText(P.mass_mg)).toMatch(/^750/);
  });

  it("previews the catch, no controls", async () => {
    renderWithProviders(<SpidersilkPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

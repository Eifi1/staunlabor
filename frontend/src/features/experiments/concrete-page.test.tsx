/**
 * The concrete's page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the
 * drawings, every equation explained; the start, freshly mixed; the 28 days gone through at once; a cube dried after a
 * day, which stops hardening; a check case's "Set it up"; the preview.
 *
 * Read for a reader who asked for reduced motion; the clock stands still until it is started in any case.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { ConcretePage, ConcretePreview } from "./concrete-page";

const X = E.concrete;
const P = X.play;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const scene = () => screen.findByRole("img", { name: X.view_scene });
const middle = (t: string, over: string) => fill(P.status.wall, { t, over });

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

describe("the concrete that hardens under water", () => {
  it("draws the wall, the cube, the course and the water, every equation explained, and starts freshly mixed", async () => {
    renderWithProviders(<ConcretePage />);
    await scene();
    expect(screen.getByRole("img", { name: X.view_course })).toBeInTheDocument();
    // Five in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    expect(screen.getByText(fill(P.status.mixed, { t: "20" }))).toBeInTheDocument();
    expect(screen.getByText(fill(X.scene.cube, { f: "0.0" }))).toBeInTheDocument();
  });

  it("goes to the end of the 28 days at once: the cube hard, the wall cool again", async () => {
    renderWithProviders(<ConcretePage />);
    await scene();
    press(P.to_end);
    const cube = fill(P.status.end, { d: "28.0", f: "24.1" });
    expect(await screen.findByText(`${cube} ${middle("20.2", "0.2")}`)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: P.to_end })).toBeDisabled();
  });

  it("stops hardening when the cube is dried after a day", async () => {
    renderWithProviders(<ConcretePage />);
    await scene();
    press(P.to_end);
    setSlider(P.wet, "1");
    const cube = fill(P.status.dry, { d: "1", f: "5.7", wet: "24.1" });
    expect(await screen.findByText(`${cube} ${middle("20.2", "0.2")}`)).toBeInTheDocument();
    expect(screen.getByText(X.scene.dry)).toBeInTheDocument();
  });

  it("sets a check case up: the wall two metres thick, 28 days on", async () => {
    renderWithProviders(<ConcretePage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[5]));
    expect(await screen.findByText((text) => text.endsWith(middle("23.2", "3.2")))).toBeInTheDocument();
    expect(sliderText(P.thick)).toMatch(/^2\.00/);
  });

  it("previews the wall and the cube, no controls", async () => {
    renderWithProviders(<ConcretePreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

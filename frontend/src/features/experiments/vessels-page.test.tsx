/**
 * The forking vessel's page against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; the start, a trunk too wide and branches too
 * narrow; the three rules that set all widths; a trunk halved; the choice of vessel, whose width the slider then is;
 * a check case's "Set it up"; the preview.
 *
 * Read for a reader who asked for reduced motion, for whom the blood stands still until Run is pressed.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { VesselsPage, VesselsPreview } from "./vessels-page";

const X = E.vessels;
const P = X.play;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const scene = () => screen.findByRole("img", { name: X.view_fork });
const trunk = (key: "narrow" | "wide" | "best", more: string, drag: string) =>
  fill(P.status[key], { name: P.parts.trunk, more, drag });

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

describe("the vessel that forks", () => {
  it("draws the fork, the costs and the drag, every equation explained, and starts off the cheapest", async () => {
    renderWithProviders(<VesselsPage />);
    await scene();
    expect(screen.getByRole("img", { name: X.view_cost })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_drag })).toBeInTheDocument();
    // Four in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    expect(sliderText(P.width)).toMatch(/^1\.40/);
    const fork = fill(P.status.fork, { more: "40" });
    expect(screen.getByText(`${trunk("wide", "40", "0.54")} ${fork}`)).toBeInTheDocument();
  });

  it("sets all three widths by a rule: the cheapest, the heart's exponent, the same area", async () => {
    renderWithProviders(<VesselsPage />);
    await scene();
    press(P.rules.cubes);
    expect(await screen.findByText(`${trunk("best", "", "1.50")} ${P.status.fork_best}`)).toBeInTheDocument();
    press(P.rules.coronary);
    const heart = fill(P.status.fork, { more: "0.8" });
    expect(await screen.findByText(`${trunk("best", "", "1.50")} ${heart}`)).toBeInTheDocument();
    press(P.rules.squares);
    const area = fill(P.status.fork, { more: "3.2" });
    expect(await screen.findByText(`${trunk("best", "", "1.50")} ${area}`)).toBeInTheDocument();
  });

  it("halves the chosen vessel: sixteen times the pressure lost, and no exponent", async () => {
    renderWithProviders(<VesselsPage />);
    await scene();
    press(P.rules.cubes);
    press(P.half);
    expect(await screen.findByText(fill(P.drop_note, { times: "16" }))).toBeInTheDocument();
    expect(screen.getByText(P.no_exponent)).toBeInTheDocument();
    const fork = fill(P.status.fork, { more: "199" });
    expect(screen.getByText(`${trunk("narrow", "450", "12.00")} ${fork}`)).toBeInTheDocument();
  });

  it("gives the slider to the vessel chosen", async () => {
    renderWithProviders(<VesselsPage />);
    await scene();
    pick(P.parts.upper);
    expect(sliderText(P.width)).toMatch(/^0\.60/);
    setSlider(P.width, "0.79");
    const best = fill(P.status.best, { name: P.parts.upper, drag: "1.51" });
    expect(await screen.findByText((text) => text.startsWith(best))).toBeInTheDocument();
    pick(P.parts.trunk);
    expect(sliderText(P.width)).toMatch(/^1\.40/);
  });

  it("sets a check case up: a trunk half as wide as the cheapest", async () => {
    renderWithProviders(<VesselsPage />);
    await scene();
    pick(P.parts.lower);
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    expect(await screen.findByText(fill(P.drop_note, { times: "16" }))).toBeInTheDocument();
    expect(sliderText(P.width)).toMatch(/^0\.50/);
  });

  it("previews the fork, no controls", async () => {
    renderWithProviders(<VesselsPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

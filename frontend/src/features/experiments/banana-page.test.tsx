/**
 * The banana's page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the drawings,
 * every equation explained; what decays on the plate and in the person; the meal and what is left of it; the sliders; a
 * check case's "Set it up"; the clock started and paused; the preview.
 *
 * Read for a reader who asked for reduced motion, so the clock stands until it is started.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { BananaPage, BananaPreview } from "./banana-page";

const X = E.banana;
const P = X.play;
const fill = (text: string, values: Record<string, string>) =>
  Object.entries(values).reduce((filled, [key, value]) => filled.replace(`{{${key}}}`, value), text);
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const scene = () => screen.findByRole("img", { name: X.view_scene });
/** The page's own line; the tiles bring status regions of theirs, empty while nothing loads. */
const status = () => screen.getAllByRole("status").find((element) => element.className.includes("text-primary"))!;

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

describe("the banana that ticks", () => {
  it("draws the scene, the doses and the surplus, every equation explained, and starts with the means", async () => {
    renderWithProviders(<BananaPage />);
    await scene();
    expect(screen.getByRole("img", { name: X.view_ladder })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_chart })).toBeInTheDocument();
    // Three in the model, one in how it is computed, one in the trick, six check cases.
    expect(legends()).toHaveLength(11);
    expect(status()).toHaveTextContent(fill(P.status.start, { plate: "13", person: "3,972" }));
    expect(screen.getAllByText("0.47 nSv")).not.toHaveLength(0);
  });

  it("counts six bananas as six times as many", async () => {
    renderWithProviders(<BananaPage />);
    await scene();
    setSlider(P.count, "6");
    expect(status()).toHaveTextContent(fill(P.status.start, { plate: "80", person: "3,972" }));
    setSlider(P.person_kg, "120");
    expect(status()).toHaveTextContent(fill(P.status.start, { plate: "80", person: "6,809" }));
  });

  it("empties the plate, and the person has the surplus on top", async () => {
    renderWithProviders(<BananaPage />);
    await scene();
    press(P.eat);
    expect(status()).toHaveTextContent(P.status.leaving);
    press("Pause");
    expect(screen.getByRole("button", { name: P.eat })).toBeDisabled();
    expect(status()).toHaveTextContent(/87 s/);
    expect(screen.getByText(`${P.plate}: 0 Bq`)).toBeInTheDocument();
  });

  it("lets the clock count when asked, and holds it", async () => {
    renderWithProviders(<BananaPage />);
    await scene();
    press("Start");
    expect(status()).toHaveTextContent(P.status.running);
    press("Pause");
    expect(status()).not.toHaveTextContent(P.status.running);
  });

  it("sets a check case up: potassium that stays for 30 days", async () => {
    renderWithProviders(<BananaPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[4]));
    expect(sliderText(P.half)).toMatch(/^720/);
    expect(screen.getAllByText("68 nSv")).not.toHaveLength(0);
  });

  it("previews the banana ticking, no controls", async () => {
    renderWithProviders(<BananaPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.getByText(`${P.plate}: 13.3 Bq`)).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

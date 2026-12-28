/**
 * The page of the Brazil nut in the shaken jar against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the
 * drawings, every equation explained; a nut shaken to the top, where the jar stops; another nut in a new jar; a check case's "Set it
 * up"; the preview.
 *
 * Read for a reader who asked for reduced motion: the jar waits until it is started, so the first line can be read.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { BrazilnutPage, BrazilnutPreview } from "./brazilnut-page";
import { SHAKES_TO_TOP } from "./simulate/brazilnut";

const X = E.brazilnut;
const S = X.play.status;
/** Hard spaces as plain ones, on both sides. */
const plain = (text: string | null) => (text ?? "").replace(/\u00a0/g, " ");
const jar = () => screen.findByRole("img", { name: X.view_jar });
/** The page's own line among the status regions: the stat tiles have empty ones. */
const lines = () => screen.getAllByRole("status").map((region) => plain(region.textContent));
const READY = plain(S.ready.replace("{{grains}}", "100"));
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
/** The widest circle in the jar: the nut. */
const nutRadius = (drawing: HTMLElement) =>
  Math.max(...[...drawing.querySelectorAll("circle")].map((disc) => Number(disc.getAttribute("r"))));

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
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("the Brazil nut in the shaken jar", () => {
  it("shows a nut under a hundred grains, the charts, every equation explained", async () => {
    renderWithProviders(<BrazilnutPage />);
    expect((await jar()).querySelectorAll("circle")).toHaveLength(101);
    for (const name of [X.view_rise, X.view_sizes]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // In the background, which is folded: found by its label, not by its role.
    expect(screen.getByLabelText(X.view_held)).toBeInTheDocument();
    // Four in the model, five check cases.
    expect(legends()).toHaveLength(9);
    expect(lines()).toContain(READY);
  });

  it("shakes the nut to the top and stops there", { timeout: 180_000 }, async () => {
    renderWithProviders(<BrazilnutPage />);
    await jar();
    act(() => fireEvent.click(screen.getByRole("radio", { name: X.play.paces.shakes })));
    // The biggest nut, the highest shake: up after some fifteen shakes, eight a second.
    setSlider(X.play.size, 4);
    setSlider(X.play.lift, 2);
    press(PLAY.start);
    const top = plain(S.top).split("{{shakes}}")[1];
    await waitFor(() => expect(lines().some((line) => line.endsWith(top))).toBe(true), { timeout: 60_000 });
    // Its way stays behind the next one's, which begins at the bottom.
    setSlider(X.play.size, 1);
    expect(lines()).toContain(READY);
  });

  it("draws the nut as wide as the slider says, down to a grain's size", async () => {
    renderWithProviders(<BrazilnutPage />);
    const drawing = await jar();
    expect(nutRadius(drawing)).toBe(23.5);
    setSlider(X.play.size, 1);
    expect(sliderText(X.play.size)).toMatch(/^1/);
    expect(nutRadius(drawing)).toBe(7.5);
  });

  it("sets up the nut only twice as wide, and offers no button where nothing is to be set", async () => {
    renderWithProviders(<BrazilnutPage />);
    await jar();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    // Five cases, three of them without a setting.
    expect(buttons).toHaveLength(2);
    act(() => fireEvent.click(buttons[1]));
    await waitFor(() => expect(sliderText(X.play.size)).toMatch(/^2/));
    expect(lines()).toContain(READY);
    // The survey has this very jar: its first seed at twice the width, lifted by one.
    expect(SHAKES_TO_TOP[1][1][0]).toBe(47);
  });

  it("previews a nut on its way, no controls", async () => {
    renderWithProviders(<BrazilnutPreview paused />);
    expect((await jar()).querySelectorAll("circle")).toHaveLength(101);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

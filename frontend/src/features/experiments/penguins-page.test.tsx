/**
 * The penguins' page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the drawings,
 * every equation explained; a round at the press of a button, after which everybody has stood outside; everybody made to
 * stand still; the wind turned off; one turn on faked frames; the check cases' "Set it up"; and the preview.
 *
 * Read for a reader who asked for reduced motion, for whom nobody walks until the run button is pressed.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { PenguinsPage, PenguinsPreview } from "./penguins-page";

const P = E.penguins;
const S = P.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent)
    .join(" ");
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const scene = () => screen.findByRole("img", { name: P.view_scene });
const START = fill(S.start, { birds: "60", edge: "24", inside: "36" });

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
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("warm in the crowd", () => {
  it("draws the huddle, the shares and the three long runs, every equation explained", async () => {
    renderWithProviders(<PenguinsPage />);
    await scene();
    expect(screen.getByRole("img", { name: P.view_shares })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: P.view_trick })).toBeInTheDocument();
    // Four in the model, one in how it is computed, five check cases.
    expect(legends()).toHaveLength(10);
    expect(status()).toContain(START);
    expect(screen.getByText(P.play.wait_none)).toBeInTheDocument();
    expect(screen.getByText(P.play.loss_note)).toBeInTheDocument();
  });

  it("has had everybody at the edge after one round, and starts again", async () => {
    renderWithProviders(<PenguinsPage />);
    await scene();
    press(P.play.round);
    expect(status()).toContain(fill(S.all, { turn: "60", fewest: "0", most: "2", cold: "2.7" }));
    press(DEFAULT_PLAY_CONTROLS_LABELS.restart);
    expect(status()).toContain(START);
  });

  it("leaves the cold where it is when all stand still", async () => {
    renderWithProviders(<PenguinsPage />);
    await scene();
    pick(P.play.still);
    press(P.play.round);
    expect(status()).toContain(fill(S.still, { turn: "60", cold: "4.5", inside: "36" }));
  });

  it("never gets the middle out without wind", async () => {
    renderWithProviders(<PenguinsPage />);
    await scene();
    press(P.play.no_wind);
    expect(screen.getByRole("button", { name: P.play.no_wind })).toBeDisabled();
    expect(screen.getByText(P.play.loss_note_calm)).toBeInTheDocument();
    press(P.play.round);
    expect(status()).toContain(fill(S.calm, { turn: "60", inside: "33", most: "24" }));
  });

  it("begins again with another number of birds", async () => {
    renderWithProviders(<PenguinsPage />);
    await scene();
    press(P.play.round);
    setSlider(P.play.birds, 37);
    expect(sliderText(P.play.birds)).toMatch(/^37\b/);
    expect(status()).toContain(fill(S.start, { birds: "37", edge: "18", inside: "19" }));
  });

  it("walks one bird after another once it runs", async () => {
    renderWithProviders(<PenguinsPage />);
    await scene();
    vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance"] });
    press(DEFAULT_PLAY_CONTROLS_LABELS.run);
    // One frame an `act`, so that each sees the last one's walk: two seconds of them, four turns or so.
    for (let i = 0; i < 125; i += 1) act(() => void vi.advanceTimersByTime(16));
    expect(status()).toMatch(/^Turn [345]: /);
  }, 60_000);

  it("sets up the check cases", async () => {
    renderWithProviders(<PenguinsPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(5);
    act(() => fireEvent.click(buttons[0]));
    expect(status()).toMatch(/^Turn 200: every bird/);
    expect(sliderText(P.play.birds)).toMatch(/^40\b/);
    act(() => fireEvent.click(buttons[4]));
    expect(sliderText(P.play.wind)).toMatch(/^1\.9\b/);
    expect(sliderText(P.play.birds)).toMatch(/^100\b/);
  });

  it("previews the huddle after its first round, no controls", async () => {
    renderWithProviders(<PenguinsPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

/**
 * The page of the bola round a post against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`):
 * the drawings, every equation explained; no word of the outcome before the throw; two balls round one way and one the
 * other, 3.6 laps each; all three one way with a faster spin; a ball that goes nowhere without one; the check cases'
 * "Set it up"; the preview.
 *
 * Read for a reader who asked for reduced motion, for whom the cords are wound at once, so no frame has to be waited for.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { BolasPage, BolasPreview } from "./bolas-page";

const X = E.bolas;
const P = X.play;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const ways = (left: string, right: string) => fill(P.status.ways, { left, right });
const turns = (count: string) => fill(P.status.turns, { turns: count });
const scene = () => screen.findByRole("img", { name: X.view_scene });
const go = () => act(() => fireEvent.click(screen.getByRole("button", { name: PLAY.start })));
/** The page's own line among the status regions (the stat tiles have empty ones), its hard spaces kept. */
const says = (line: string) =>
  waitFor(() => expect(screen.getAllByRole("status").map((element) => element.textContent)).toContain(line));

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

describe("the bola round a post", () => {
  it("draws the bola before the post, every equation explained, and says nothing of what will happen", async () => {
    renderWithProviders(<BolasPage />);
    await scene();
    expect(screen.getByRole("img", { name: X.view_turns })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_split })).toBeInTheDocument();
    // Four in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    await says(P.status.guess);
  });

  it("winds two balls round one way and one the other, 3.6 laps each", async () => {
    renderWithProviders(<BolasPage />);
    await scene();
    go();
    await says(`${ways("2", "1")} ${turns("3.6")}`);
  });

  it("waits again when the spin is set, and takes all three the same way at three turns a second", async () => {
    renderWithProviders(<BolasPage />);
    await scene();
    go();
    setSlider(P.spin, "3");
    await says(P.status.guess);
    go();
    await says(`${ways("3", "0")} ${turns("3.6")}`);
  });

  it("leaves the ball ahead hanging when nothing turns and its cord points along the flight", async () => {
    renderWithProviders(<BolasPage />);
    await scene();
    setSlider(P.spin, "0");
    setSlider(P.angle, "0");
    go();
    await says(`${ways("1", "1")} ${turns("3.6")} ${fill(P.status.hangs, { balls: "1" })}`);
  });

  it("gives no energy left when a ball flies straight into the post", async () => {
    renderWithProviders(<BolasPage />);
    await scene();
    expect(screen.queryByText(P.kept_note)).not.toBeInTheDocument();
    setSlider(P.angle, "30");
    expect(await screen.findByText(P.kept_note)).toBeInTheDocument();
  });

  it("sets up the bola without a spin", async () => {
    renderWithProviders(<BolasPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    await waitFor(() => expect(sliderText(P.spin)).toMatch(/^0\.0\b/));
    await says(`${ways("2", "1")} ${turns("3.6")}`);
  });

  it("previews the throw, no controls", async () => {
    renderWithProviders(<BolasPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

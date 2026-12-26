/**
 * The page of throwing to get about in space against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; no word of the outcome before the first throw; home
 * after 80 s, turned by the second throw; further away when she throws the wrong way; standing still, and too late; the
 * check cases' "Set it up"; the preview.
 *
 * Read for a reader who asked for reduced motion, for whom the outcome stands at once, so no frame has to be waited for.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { SpacethrowPage, SpacethrowPreview } from "./spacethrow-page";

const X = E.spacethrow;
const P = X.play;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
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

describe("throwing to get about in space", () => {
  it("draws her adrift, every equation explained, and says nothing of what will happen", async () => {
    renderWithProviders(<SpacethrowPage />);
    await scene();
    expect(screen.getByRole("img", { name: X.view_gap })).toBeInTheDocument();
    // Three in the model, two in how it is computed, five check cases.
    expect(legends()).toHaveLength(10);
    await says(P.status.guess);
  });

  it("brings her home after 80 seconds, turned by the second throw", async () => {
    renderWithProviders(<SpacethrowPage />);
    await scene();
    go();
    await says(`${fill(P.status.home, { seconds: "80" })} ${fill(P.status.turned, { number: "2" })}`);
  });

  it("waits again when the way is changed, and drives her off when she throws towards the ship", async () => {
    renderWithProviders(<SpacethrowPage />);
    await scene();
    go();
    act(() => fireEvent.click(screen.getByRole("radio", { name: P.way_towards })));
    await says(P.status.guess);
    go();
    await says(P.status.lost);
  });

  it("leaves her standing when the throw just cancels the drift", async () => {
    renderWithProviders(<SpacethrowPage />);
    await scene();
    setSlider(P.astronaut, "90");
    setSlider(P.tools, "1");
    setSlider(P.tool, "10");
    setSlider(P.drift, "0.5");
    go();
    await says(P.status.stands);
  });

  it("asks another question without a drift, and says when the air is gone first", async () => {
    renderWithProviders(<SpacethrowPage />);
    await scene();
    setSlider(P.drift, "0");
    await says(P.status.guess_still);
    setSlider(P.tools, "1");
    setSlider(P.tool, "0.5");
    setSlider(P.throw, "1");
    go();
    await says(fill(P.status.late, { minutes: "30" }));
  });

  it("sets up the exercise with the ten-kilogram bag", async () => {
    renderWithProviders(<SpacethrowPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(5);
    act(() => fireEvent.click(buttons[0]));
    await waitFor(() => expect(sliderText(P.tool)).toMatch(/^10\.0\b/));
    await says(`${fill(P.status.home, { seconds: "23" })} ${fill(P.status.turned, { number: "1" })}`);
  });

  it("previews the throws, no controls", async () => {
    renderWithProviders(<SpacethrowPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

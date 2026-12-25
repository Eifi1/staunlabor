/**
 * The page of the cord that winds up against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; both balls alike at the start and no word of who
 * gets faster; twice as fast through the tube at half the cord and as fast as before round the pole; a shorter cord; the
 * check cases' "Set it up"; the preview.
 *
 * Read for a reader who asked for reduced motion, for whom the cords are short at once, so no frame has to be waited for.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { TetherballPage, TetherballPreview } from "./tetherball-page";

const X = E.tetherball;
const P = X.play;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const done = (cord: string, tube: string, pole: string, work: string) =>
  fill(P.status.done, { cord, tube, pole, work });
const scene = () => screen.findByRole("img", { name: X.view_pair });
const go = () => act(() => fireEvent.click(screen.getByRole("button", { name: PLAY.start })));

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

describe("the cord that winds up", () => {
  it("draws both balls alike, every equation explained, and says nothing of who gets faster", async () => {
    renderWithProviders(<TetherballPage />);
    const view = within(await scene());
    expect(view.getAllByText("5.0 m/s")).toHaveLength(2);
    expect(screen.getByRole("img", { name: X.view_speed })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_angle })).toBeInTheDocument();
    // Four in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    expect(screen.getByText(fill(P.status.guess, { speed: "5.0" }))).toBeInTheDocument();
  });

  it("makes the pulled ball twice as fast at half the cord and leaves the wound one as it was", async () => {
    renderWithProviders(<TetherballPage />);
    const view = within(await scene());
    go();
    expect(await screen.findByText(done("1.25", "10.0", "5.0", "10.1"))).toBeInTheDocument();
    expect(view.getByText("10.0 m/s")).toBeInTheDocument();
    expect(view.getByText("5.0 m/s")).toBeInTheDocument();
  });

  it("waits again when the cord's end is set, and pulls harder on a shorter one", async () => {
    renderWithProviders(<TetherballPage />);
    await scene();
    go();
    setSlider(P.left, "40");
    expect(await screen.findByText(fill(P.status.guess, { speed: "5.0" }))).toBeInTheDocument();
    go();
    expect(await screen.findByText(done("1.00", "12.5", "5.0", "17.7"))).toBeInTheDocument();
  });

  it("sets up the lecture's puck, 9.4 J of work", async () => {
    renderWithProviders(<TetherballPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    expect(await screen.findByText(done("0.50", "10.0", "5.0", "9.4"))).toBeInTheDocument();
    await waitFor(() => expect(sliderText(P.mass)).toMatch(/^250\b/));
  });

  it("previews both balls, no controls", async () => {
    renderWithProviders(<TetherballPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

/**
 * The chocolate's page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the
 * drawings, every equation explained; left alone, tempered, warmed too far and seeded; the check cases' "Set it up"; and
 * the preview.
 *
 * Read for a reader who asked for reduced motion, for whom the drawing stands at the course's end.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { ChocolatePage, ChocolatePreview } from "./chocolate-page";
import { useTried } from "./tried";

const C = E.chocolate;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
/** The play's line under the sliders. */
const status = () =>
  screen.getAllByRole("status").find((element) => element.textContent?.includes("fourth day"))?.textContent;
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const scene = () => screen.findByRole("img", { name: C.view_scene });

beforeEach(() => {
  useTried.getState().forget();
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

describe("chocolate that snaps", () => {
  it("draws the chocolate, its course and the trick, every equation explained, left alone at first", async () => {
    renderWithProviders(<ChocolatePage />);
    await scene();
    expect(screen.getByRole("img", { name: C.view_chart })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: C.view_trick })).toBeInTheDocument();
    // Three in the model, one in how it is computed, five check cases.
    expect(legends()).toHaveLength(9);
    expect(status()).toBe(fill(C.play.status.none, { five: "31", rebuilt: "69" }));
    expect(screen.queryByRole("slider", { name: C.play.work })).not.toBeInTheDocument();
    expect(screen.getByText(C.stage.kept)).toBeInTheDocument();
  });

  it("tempers: two parts in a hundred of seeds, and only 3 % is rebuilt", async () => {
    renderWithProviders(<ChocolatePage />);
    await scene();
    pick(C.play.temper);
    await waitFor(() => expect(status()).toBe(fill(C.play.status.good, { seeds: "2.03", five: "97", rebuilt: "3" })));
  });

  it("loses the seeds at 35 °C, and pours a mush after a colder stage", async () => {
    renderWithProviders(<ChocolatePage />);
    await scene();
    pick(C.play.temper);
    setSlider(C.play.work, "35");
    await waitFor(() => expect(status()).toBe(fill(C.play.status.lost, { work: "35.0", rebuilt: "69" })));
    setSlider(C.play.work, "31");
    setSlider(C.play.low, "20");
    await waitFor(() => expect(status()).toBe(fill(C.play.status.thick, { solid: "37", rebuilt: "1" })));
  });

  it("sets up the seeded cases and the four days", async () => {
    renderWithProviders(<ChocolatePage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(5);
    act(() => fireEvent.click(buttons[2]));
    await waitFor(() => expect(status()).toBe(fill(C.play.status.good, { seeds: "4.13", five: "98", rebuilt: "2" })));
    act(() => fireEvent.click(buttons[3]));
    await waitFor(() => expect(status()).toContain("0.14"));
    act(() => fireEvent.click(buttons[4]));
    await waitFor(() => expect(status()).toBe(fill(C.play.status.none, { five: "14", rebuilt: "92" })));
  });

  it("starts over from the pour when asked, and a change shows the end again", async () => {
    renderWithProviders(<ChocolatePage />);
    await scene();
    act(() => fireEvent.click(screen.getByRole("button", { name: PLAY.restart })));
    await waitFor(() => expect(screen.getByText(C.stage.mould)).toBeInTheDocument());
    setSlider(C.play.set, "10");
    await waitFor(() => expect(screen.getByText(C.stage.kept)).toBeInTheDocument());
  });

  it("previews the tempering, no controls", async () => {
    renderWithProviders(<ChocolatePreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.getByText(C.stage.cold)).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

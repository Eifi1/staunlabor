/**
 * The rocket equation page against the engine's defaults (`src/test/experiments.ts`): the candle, the chart, every equation explained;
 * every line of the status with a setting that gives it; the goals' buttons; a check case by "Set it up"; the start of the burn; and the
 * preview.
 *
 * The burn is mostly read for a reader who asked for reduced motion, for whom it goes straight to its end, so no frame has to be waited
 * for.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { RocketequationPage, RocketequationPreview } from "./rocketequation-page";

const X = E.rocketequation;
const P = X.play;
const S = P.status;
/** Hard spaces as plain ones, on both sides. */
const plain = (text: string | null) => (text ?? "").replaceAll("\u00a0", " ");
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const rocket = () => screen.findByRole("img", { name: X.view_rocket });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
/** Whether the page's own line says so: the kit's tiles have status regions of their own. */
const says = (line: string, values: Record<string, string>) =>
  expect(screen.getAllByRole("status").map((region) => plain(region.textContent))).toContain(plain(fill(line, values)));

function motion(reduced: boolean) {
  // jsdom has no matchMedia; here it answers as the browser of a reader who did or did not ask for reduced motion.
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: reduced && query === "(prefers-reduced-motion: reduce)",
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  }));
}

beforeEach(() => {
  mockExperiments();
  motion(true);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("the fuel that carries the fuel", () => {
  it("draws the candle and the chart, every equation explained, and waits", async () => {
    renderWithProviders(<RocketequationPage />);
    await rocket();
    expect(screen.getByRole("img", { name: X.view_planet })).toBeInTheDocument();
    // Four in the model, two in how it is computed, one in the trick, six check cases.
    expect(legends()).toHaveLength(13);
    says(S.ready, { fuel: "88.4", left: "11.6" });
    const heights = screen.getAllByTestId("slice").map((slice) => Number(slice.getAttribute("height")));
    expect(heights).toHaveLength(10);
    // 248 units for 100 t: the first km/s takes 19.93 of them.
    expect(heights[0]).toBeCloseTo((248 * 19.92626) / 100, 3);
    expect(screen.queryByTestId("flame")).not.toBeInTheDocument();
    expect(screen.getByTestId("dot-earth")).toBeInTheDocument();
    expect(screen.getByTestId("dot-widest")).toBeInTheDocument();
  });

  it("burns down to what arrives, and is whole again for another goal", async () => {
    renderWithProviders(<RocketequationPage />);
    await rocket();
    press(PLAY.start);
    says(S.done, { goal: "9.7", left: "11.6" });
    pick(P.goals.moon);
    says(S.ready, { fuel: "41.3", left: "58.7" });
    expect(screen.getAllByTestId("slice")).toHaveLength(3);
  });

  it("says when too little would be left to build a rocket from", async () => {
    renderWithProviders(<RocketequationPage />);
    await rocket();
    setSlider(P.exhaust, 3);
    says(S.ready_light, { fuel: "96.1", left: "3.9", least: "4" });
    press(PLAY.start);
    says(S.done_light, { goal: "9.7", left: "3.9", least: "4" });
    // The Earth still fits into the chart: exp(11.186/3) is 41.6 t for each.
    expect(screen.getByTestId("dot-earth")).toBeInTheDocument();
    setSlider(P.exhaust, 2);
    expect(screen.queryByTestId("dot-earth")).not.toBeInTheDocument();
  });

  it("writes the smallest rest with the digits it needs", async () => {
    renderWithProviders(<RocketequationPage />);
    await rocket();
    setSlider(P.exhaust, 2);
    setSlider(P.speed, 20);
    says(S.ready_light, { fuel: "99.995", left: "0.005", least: "4" });
  });

  it("sets up Hippke's rocket that leaves the Earth", async () => {
    renderWithProviders(<RocketequationPage />);
    await rocket();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    says(S.ready_light, { fuel: "96.2", left: "3.8", least: "4" });
  });

  it("begins full when it moves, and offers a pause", async () => {
    motion(false);
    renderWithProviders(<RocketequationPage />);
    await rocket();
    press(PLAY.start);
    expect(screen.getByRole("button", { name: PLAY.pause })).toBeInTheDocument();
  });

  it("previews the candle, no controls", async () => {
    renderWithProviders(<RocketequationPreview paused />);
    expect(await rocket()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

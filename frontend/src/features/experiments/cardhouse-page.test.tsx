/**
 * The house of cards' page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the
 * drawings, every equation explained; the house built until its third storey slides; the three tables, on one of which the
 * second storey gives first; the lean at which any height stands, and one too wide for a laid card; the check cases'
 * "Set it up"; and the preview.
 *
 * The building is run on faked animation frames.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { CardhousePage, CardhousePreview } from "./cardhouse-page";

const X = E.cardhouse;
const S = X.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent)
    .join(" ");
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const scene = () => screen.findByRole("img", { name: X.view_scene });
const PAIR = fill(S.holds, { need: "0.233", table: "0.350", tallest: "2" });
const FALLEN = fill(S.table, { need: "0.395", table: "0.350", tallest: "2" });

/** Lets so many tenths of a second go by, drawn one by one: each frame has to see what the last one set. */
async function passes(tenths: number) {
  for (let k = 0; k < tenths; k++) {
    await act(async () => {
      vi.advanceTimersByTime(100);
    });
  }
}

beforeEach(() => {
  mockExperiments();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("the house of cards", () => {
  it("draws the pair, the chart and the trick, every equation explained, and waits for the builder", async () => {
    renderWithProviders(<CardhousePage />);
    await scene();
    expect(screen.getByRole("img", { name: X.view_chart })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_trick })).toBeInTheDocument();
    // Five in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(13);
    expect(status()).toContain(PAIR);
    expect(screen.getByText(fill(X.scene.cards, { n: "2" }))).toBeInTheDocument();
  });

  it("builds storey by storey until the third slides, and once more from a pair", async () => {
    vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance"] });
    renderWithProviders(<CardhousePage />);
    await scene();
    press("Start");
    await passes(18);
    expect(status()).toContain(fill(S.last, { need: "0.333", table: "0.350" }));
    await passes(40);
    expect(status()).toContain(FALLEN);
    // The fall is over: the button offers to build again, from a single pair.
    press("Start");
    expect(status()).toContain(PAIR);
  });

  it("holds no pair on a slippery table, and lets the second storey go first on a grippy one", async () => {
    renderWithProviders(<CardhousePage />);
    await scene();
    press(fill(X.play.slippery, { mu: "0.20" }));
    expect(status()).toContain(fill(S.none, { bare: "0.233", table: "0.200" }));
    press(fill(X.play.grippy, { mu: "0.60" }));
    setSlider(X.play.storeys, 4);
    expect(status()).toContain(fill(S.last, { need: "0.411", table: "0.600" }));
    setSlider(X.play.storeys, 5);
    expect(status()).toContain(fill(S.card, { upstairs: "0.411", card: "0.400", tallest: "4" }));
  });

  it("stands at any height where the cards are steep enough", async () => {
    renderWithProviders(<CardhousePage />);
    await scene();
    setSlider(X.play.storeys, 8);
    expect(status()).toContain(fill(S.table, { need: "0.441", table: "0.350", tallest: "2" }));
    press(X.play.enough);
    expect(sliderText(X.play.lean)).toMatch(/^19/);
    expect(status()).toContain(S.any.split("{{")[0]);
  });

  it("says so where no laid card reaches, and pushes the pairs together for a second storey", async () => {
    renderWithProviders(<CardhousePage />);
    await scene();
    setSlider(X.play.table, 0.6);
    setSlider(X.play.storeys, 2);
    setSlider(X.play.lean, 35);
    expect(status()).toContain(fill(S.wide, { need: "0.350", table: "0.600" }));
    expect(screen.getByText(fill(X.scene.cards, { n: "2" }))).toBeInTheDocument();
    setSlider(X.play.storeys, 2);
    expect(sliderText(X.play.lean)).toMatch(/^30/);
  });

  it("sets the check cases up", async () => {
    renderWithProviders(<CardhousePage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    expect(status()).toContain(fill(S.wide, { need: "0.377", table: "0.380" }));
    act(() => fireEvent.click(buttons[2]));
    expect(screen.getByText(fill(X.scene.cards, { n: "26" }))).toBeInTheDocument();
    act(() => fireEvent.click(buttons[5]));
    expect(status()).toContain(S.any.split("{{")[0]);
  });

  it("previews the building, no controls", async () => {
    renderWithProviders(<CardhousePreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

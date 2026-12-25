/**
 * The ladder's page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the
 * drawings, every equation explained; the climber by the slider, below the middle, above it and past the limit; the
 * climb run until the ladder lies on the ground; the three angles, a floor too smooth for the empty ladder and one too
 * smooth for anyone; the check cases' "Set it up"; and the preview.
 *
 * The climb is run on faked animation frames.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { LadderPage, LadderPreview } from "./ladder-page";

const X = E.ladder;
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
const SLIPPED = fill(S.slipped, { limit: "67", floor: "0.300" });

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

describe("when the ladder slips", () => {
  it("draws the ladder, the chart and the trick, every equation explained, and waits for the climber", async () => {
    renderWithProviders(<LadderPage />);
    await scene();
    expect(screen.getByRole("img", { name: X.view_chart })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_trick })).toBeInTheDocument();
    // Five in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    expect(status()).toContain(fill(S.lower, { need: "0.039", empty: "0.233" }));
    expect(screen.getByText(X.scene.slips)).toBeInTheDocument();
  });

  it("holds better than empty below the middle, worse above it, and slips past 67 %", async () => {
    renderWithProviders(<LadderPage />);
    await scene();
    setSlider(X.play.place, 60);
    expect(status()).toContain(fill(S.upper, { need: "0.272", floor: "0.300", limit: "67" }));
    setSlider(X.play.place, 80);
    expect(status()).toContain(SLIPPED);
  });

  it("sends the climber up until the ladder lies on the ground, and once more from the foot", async () => {
    vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance"] });
    renderWithProviders(<LadderPage />);
    await scene();
    press("Start");
    await passes(30);
    expect(status()).not.toContain(SLIPPED);
    await passes(70);
    expect(status()).toContain(SLIPPED);
    // The slide is over: the button offers the climb again, from the foot.
    press("Start");
    expect(status()).toContain(S.lower.split(":")[0]);
  });

  it("holds to the top at 1 in 4 and where it is steep enough", async () => {
    renderWithProviders(<LadderPage />);
    await scene();
    press(X.play.rule);
    setSlider(X.play.place, 100);
    expect(status()).toContain(fill(S.top, { need: "0.229", floor: "0.300" }));
    press(X.play.flat);
    expect(status()).toContain(fill(S.slipped, { limit: "52", floor: "0.300" }));
    press(X.play.enough);
    expect(sliderText(X.play.angle)).toMatch(/^72/);
    expect(status()).toContain(S.top.split(":")[0]);
  });

  it("says so where only the climber holds it, where it slips at once, and what it does empty", async () => {
    renderWithProviders(<LadderPage />);
    await scene();
    setSlider(X.play.friction, 0.2);
    expect(status()).toContain(S.only_with.split(".")[0]);
    setSlider(X.play.friction, 0.05);
    setSlider(X.play.angle, 45);
    expect(status()).toContain(S.at_once);
    expect(screen.getByRole("button", { name: X.play.enough })).toBeDisabled();
    setSlider(X.play.climber, 0);
    expect(status()).toContain(fill(S.empty_slips, { need: "0.500", floor: "0.050" }));
    setSlider(X.play.friction, 0.6);
    expect(status()).toContain(fill(S.empty_holds, { need: "0.500", floor: "0.600" }));
  });

  it("sets the check cases up", async () => {
    renderWithProviders(<LadderPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    expect(status()).toContain(fill(S.empty_holds, { need: "0.377", floor: "0.380" }));
    act(() => fireEvent.click(buttons[4]));
    expect(status()).toContain(fill(S.lower, { need: "0.284", empty: "0.289" }));
    act(() => fireEvent.click(buttons[5]));
    expect(status()).toContain(fill(S.top, { need: "0.229", floor: "0.300" }));
  });

  it("previews the climb, no controls", async () => {
    renderWithProviders(<LadderPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

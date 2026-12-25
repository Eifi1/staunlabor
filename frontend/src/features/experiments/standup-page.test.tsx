/**
 * The page about getting up from a chair against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; the straight back, the lean that is enough, feet
 * under the knees, a swing and too much of it; a load on the back and in the hands; the try drawn to its end and sat
 * down again; the check cases' "Set it up"; and the preview.
 *
 * The try is run on faked animation frames.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { StandupPage, StandupPreview } from "./standup-page";

const X = E.standup;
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
const leaning = (deg: string) => screen.queryByText(fill(X.scene.lean, { deg }));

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

describe("getting up from a chair", () => {
  it("draws the figure, the chart and the trick, every equation explained, and stays seated at first", async () => {
    renderWithProviders(<StandupPage />);
    await scene();
    expect(screen.getByRole("img", { name: X.view_chart })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_trick })).toBeInTheDocument();
    // Five in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    expect(status()).toContain(fill(S.back, { away: "15.0", lean: "46" }));
    expect(screen.getByRole("button", { name: X.play.sit })).toBeDisabled();
  });

  it("gets up with just enough lean, not with the feet under the knees", async () => {
    renderWithProviders(<StandupPage />);
    await scene();
    press(X.play.enough);
    expect(sliderText(X.play.lean)).toMatch(/^46/);
    expect(status()).toContain(S.edge);
    setSlider(X.play.lean, 60);
    expect(status()).toContain(fill(S.up, { away: "3.1" }));
    press(X.play.square);
    expect(status()).toContain(fill(S.back_feet, { away: "10.8" }));
    expect(screen.getByRole("button", { name: X.play.enough })).toBeDisabled();
  });

  it("gets up with a swing, not with too little of it, and goes over the toes with too much", async () => {
    renderWithProviders(<StandupPage />);
    await scene();
    press(X.play.swing);
    expect(status()).toContain(fill(S.swing, { away: "4.5", speed: "0.40" }));
    setSlider(X.play.speed, 0.1);
    expect(status()).toContain(fill(S.back_swing, { away: "4.5", needed: "0.18", speed: "0.10" }));
    // 0.4426 m/s are needed: shown rounded up, for 0.44 are too little.
    setSlider(X.play.lean, 0);
    setSlider(X.play.shins, 25);
    setSlider(X.play.speed, 0.44);
    expect(status()).toContain(fill(S.back_swing, { away: "11.7", needed: "0.45", speed: "0.44" }));
    setSlider(X.play.lean, 60);
    setSlider(X.play.shins, 35);
    setSlider(X.play.speed, 0.8);
    expect(status()).toContain(S.forward);
  });

  it("needs more lean with the load on the back than with it in the hands", async () => {
    renderWithProviders(<StandupPage />);
    await scene();
    setSlider(X.play.load, 10);
    expect(status()).toContain(fill(S.back, { away: "18.7", lean: "55" }));
    act(() => fireEvent.click(screen.getByRole("radio", { name: X.play.in_hands })));
    expect(status()).toContain(fill(S.back, { away: "8.2", lean: "19" }));
  });

  it("draws the try to its end, and sits down again", async () => {
    vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance"] });
    renderWithProviders(<StandupPage />);
    await scene();
    press(X.play.enough);
    expect(leaning("46")).toBeInTheDocument();
    press(X.play.try);
    await passes(30);
    expect(leaning("0")).toBeInTheDocument();
    press(X.play.sit);
    expect(leaning("46")).toBeInTheDocument();
    // A vain try ends on the seat again.
    press(X.play.straight);
    press(X.play.try);
    await passes(20);
    expect(leaning("0")).toBeInTheDocument();
    expect(status()).toContain(fill(S.back, { away: "15.0", lean: "46" }));
  });

  it("sets the check cases up", async () => {
    renderWithProviders(<StandupPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    expect(status()).toContain(fill(S.swing, { away: "4.0", speed: "0.40" }));
    // Standing: leaning enough, and drawn at the top.
    act(() => fireEvent.click(buttons[2]));
    expect(sliderText(X.play.lean)).toMatch(/^46/);
    expect(leaning("0")).toBeInTheDocument();
    act(() => fireEvent.click(buttons[5]));
    expect(sliderText(X.play.load)).toMatch(/^10/);
    expect(leaning("20")).toBeInTheDocument();
  });

  it("previews a vain try and a good one, no controls", async () => {
    renderWithProviders(<StandupPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

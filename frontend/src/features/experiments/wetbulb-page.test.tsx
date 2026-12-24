/**
 * The page on sweating in hot air against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings and every equation explained; at 35 °C and 40 % the
 * sweat suffices, at 90 % most of it runs; saturated, dry and cool air; the check cases' "Set it
 * up"; the drops' stop; and the preview.
 *
 * Read for a reader who asked for reduced motion, so the drops wait for a press.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { WetbulbPage, WetbulbPreview } from "./wetbulb-page";

const W = E.wetbulb;
const S = W.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The line beside the drawing, among whatever else the page announces. */
const statuses = () => screen.getAllByRole("status").map((element) => element.textContent);
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const scene = () => screen.findByRole("img", { name: W.view_scene });

beforeEach(() => {
  mockExperiments();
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

describe("sweating in hot air", () => {
  it("draws the person, the airs and the trick, every equation explained, the sweat sufficing at first", async () => {
    renderWithProviders(<WetbulbPage />);
    await scene();
    for (const name of [W.view_chart, W.view_trick]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // Five in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(13);
    expect(statuses()).toContain(fill(S.enough, { evaporated: "0.24" }));
    expect(screen.getByText("74 %")).toBeInTheDocument();
    expect(screen.getByText(fill(W.trick.need, { w: "159" }))).toBeInTheDocument();
    expect(document.body.textContent).not.toMatch(/experiments\.[a-z]/);
  });

  it("at the same 35 degrees lets most of the sweat run in damp air, and keeps up with 45 dry ones", async () => {
    renderWithProviders(<WetbulbPage />);
    await scene();
    press("35 °C, 90 %");
    expect(statuses()).toContain(fill(S.damp, { sweat: "0.50", evaporated: "0.09" }));
    expect(screen.getByText("33.4 °C")).toBeInTheDocument();
    press("45 °C, 10 %");
    expect(statuses()).toContain(fill(S.enough, { evaporated: "0.41" }));
  });

  it("says when nothing evaporates, when the sweat runs short and when none is needed", async () => {
    renderWithProviders(<WetbulbPage />);
    await scene();
    setSlider(W.play.humidity, "100");
    expect(statuses()).toContain(fill(S.shut, { warming: "2.56" }));
    setSlider(W.play.humidity, "10");
    setSlider(W.play.air, "52");
    expect(statuses()).toContain(fill(S.dry, { evaporated: "0.50" }));
    expect(screen.getByText(W.play.no_limit)).toBeInTheDocument();
    setSlider(W.play.air, "20");
    expect(statuses()).toContain(S.none);
    expect(screen.getByText(W.play.too_cool)).toBeInTheDocument();
  });

  it("sets up the check cases, each with its own skin", async () => {
    renderWithProviders(<WetbulbPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    expect(sliderText(W.play.skin)).toMatch(/^36\.2\b/);
    act(() => fireEvent.click(buttons[5]));
    expect(sliderText(W.play.skin)).toMatch(/^35\.0\b/);
    expect(statuses()).toContain(fill(S.shut, { warming: "2.56" }));
  });

  it("starts and stops the drops", async () => {
    renderWithProviders(<WetbulbPage />);
    await scene();
    press(PLAY.start);
    expect(screen.getByRole("button", { name: PLAY.pause })).toBeInTheDocument();
    press(PLAY.pause);
    expect(screen.queryByRole("button", { name: PLAY.pause })).not.toBeInTheDocument();
  });

  it("previews damp air, no controls", async () => {
    renderWithProviders(<WetbulbPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.getByText("33.4 °C")).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

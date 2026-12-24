/**
 * The page of the hob that stays cold against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings and every equation explained; steel, aluminium and its
 * foil; the pan lifted; the water brought to the boil; a change's fresh water; the check cases'
 * "Set it up"; and the preview.
 *
 * Read for a reader who asked for reduced motion, so the page waits for a press; frames are
 * stepped by hand.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { formatNumber } from "@/shared/lib/format";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { InductionhobPage, InductionhobPreview } from "./inductionhob-page";

const R = E.inductionhob;
const S = R.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The line beside the drawing, among whatever else the page announces. */
const statuses = () => screen.getAllByRole("status").map((element) => element.textContent);
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const scene = () => screen.findByRole("img", { name: R.view_scene });

/** Steps the browser's frames by hand: `run(n)` plays `n` frames of a twentieth of a second. */
function frames() {
  let next: FrameRequestCallback | null = null;
  let now = 1000;
  vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => {
    next = callback;
    return 1;
  });
  vi.stubGlobal("cancelAnimationFrame", () => {
    next = null;
  });
  return (n: number) => {
    for (let i = 0; i < n; i += 1) {
      act(() => {
        const callback = next;
        next = null;
        now += 50;
        callback?.(now);
      });
    }
  };
}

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

const reached = (amps: string, coil: string) => fill(S.reached, { amps, pan: formatNumber(1800, 0, "de-CH"), coil });

describe("the hob that stays cold", () => {
  it("draws the hob, the current and the trick, every equation explained, the steel pan at 1800 W", async () => {
    renderWithProviders(<InductionhobPage />);
    await scene();
    for (const name of [R.view_chart, R.view_trick]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // Three in the model, three in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    expect(statuses()).toContain(reached("28.1", "114"));
    expect(document.body.textContent).not.toMatch(/experiments\.[a-z]/);
  });

  it("heats itself more than a thick pan of aluminium, and foil as well as steel", async () => {
    renderWithProviders(<InductionhobPage />);
    await scene();
    pick(R.play.metals.aluminium);
    expect(statuses()).toContain(fill(S.losing, { amps: "30.0", pan: "106", coil: "129" }));
    expect(screen.getByText(R.play.most)).toBeInTheDocument();
    setSlider(R.play.khz, 100);
    expect(statuses()).toContain(fill(S.limited, { amps: "30.0", pan: "219", coil: "129" }));
    setSlider(R.play.khz, 24);
    press(R.play.foil);
    expect(statuses().some((text) => text?.startsWith(S.reached.split("{{")[0]))).toBe(true);
    expect(screen.queryByText(R.play.most)).not.toBeInTheDocument();
  });

  it("falls short of the power asked for once the steel pan is lifted by 15 mm", async () => {
    renderWithProviders(<InductionhobPage />);
    await scene();
    setSlider(R.play.gap, 20);
    expect(statuses()).toContain(fill(S.limited, { amps: "30.0", pan: "782", coil: "129" }));
    setSlider(R.play.asked, 200);
    expect(statuses().some((text) => text?.includes("200 W"))).toBe(true);
  });

  it("brings the litre to the boil in 3.1 minutes and starts a change with cold water", async () => {
    const run = frames();
    renderWithProviders(<InductionhobPage />);
    await scene();
    expect(screen.getByText("20 °C")).toBeInTheDocument();
    press(PLAY.start);
    // The first frame only sets the clock; then thirty times faster than at the hob: 186 s in 6.2.
    run(130);
    expect(screen.getByText("100 °C")).toBeInTheDocument();
    expect(screen.getByText(fill(R.scene.time, { min: "3.1" }))).toBeInTheDocument();
    expect(statuses()).toContain(`${reached("28.1", "114")} ${S.boils}`);
    setSlider(R.play.asked, 1000);
    expect(screen.getByText("20 °C")).toBeInTheDocument();
  });

  it("sets up the checks of the foil and of the steel pan", async () => {
    renderWithProviders(<InductionhobPage />);
    await scene();
    const cases = screen.getAllByRole("button", { name: new RegExp(E.checks.set_up) });
    expect(cases).toHaveLength(6);
    act(() => fireEvent.click(cases[2]));
    expect(sliderText(R.play.thickness)).toMatch(/^0\.016\b/);
    expect(screen.getByRole("radio", { name: R.play.metals.aluminium })).toBeChecked();
    act(() => fireEvent.click(cases[4]));
    expect(sliderText(R.play.thickness)).toMatch(/^3\.000\b/);
    expect(statuses()).toContain(reached("28.1", "114"));
  });

  it("previews the pan heating its water, no controls", async () => {
    renderWithProviders(<InductionhobPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

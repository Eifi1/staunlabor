/**
 * The page on the clay pot cooler against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`):
 * the drawings and every equation explained; the vegetables on their way, cold, and warm again once the sand is dry; damp
 * air; water that outlasts the film; the check cases' "Set it up"; the film's buttons; and the preview.
 *
 * Read for a reader who asked for reduced motion, so the film waits and its hour is typed.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { ClaycoolerPage, ClaycoolerPreview } from "./claycooler-page";

const W = E.claycooler;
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

describe("the clay pot cooler", () => {
  it("draws the pots, the hours and the trick, every equation explained, air-warm at first", async () => {
    renderWithProviders(<ClaycoolerPage />);
    await scene();
    for (const name of [W.view_chart, W.view_trick]) expect(screen.getByLabelText(name)).toBeInTheDocument();
    // Three in the model, three in how it is computed, one in the trick, six check cases.
    expect(legends()).toHaveLength(13);
    expect(statuses()).toContain(fill(S.cooling, { food: "38.0", pot: "23.1" }));
    expect(document.body.textContent).not.toMatch(/experiments\.[a-z]/);
  });

  it("cools the vegetables while the sand is wet and lets them warm up once it is dry", async () => {
    renderWithProviders(<ClaycoolerPage />);
    await scene();
    setSlider(W.play.hour, "6");
    expect(statuses()).toContain(fill(S.cooling, { food: "28.1", pot: "23.1" }));
    setSlider(W.play.hour, "18");
    expect(statuses()).toContain(fill(S.cold, { food: "23.4", less: "14.6" }));
    setSlider(W.play.hour, "48");
    expect(statuses()).toContain(fill(S.dry, { dry: "19.1", food: "37.6" }));
  });

  it("hardly cools in damp heat, and then the water outlasts the film", async () => {
    renderWithProviders(<ClaycoolerPage />);
    await scene();
    press(W.play.damp);
    expect(statuses()).toContain(fill(S.damp, { drop: "1.8" }));
    expect(screen.getByText(W.play.lasts)).toBeInTheDocument();
    press(W.play.mild);
    expect(sliderText(W.play.humidity)).toMatch(/^40\b/);
    press(W.play.desert);
    expect(sliderText(W.play.air)).toMatch(/^38\.0\b/);
  });

  it("sets up the check cases, the pot air-warm again", async () => {
    renderWithProviders(<ClaycoolerPage />);
    await scene();
    setSlider(W.play.hour, "12");
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    expect(sliderText(W.play.air)).toMatch(/^18\.0\b/);
    expect(sliderText(W.play.hour)).toMatch(/^0\.0\b/);
    expect(statuses()).toContain(fill(S.cooling, { food: "18.0", pot: "13.5" }));
  });

  it("starts and stops the film", async () => {
    renderWithProviders(<ClaycoolerPage />);
    await scene();
    press(PLAY.start);
    expect(screen.getByRole("button", { name: PLAY.pause })).toBeInTheDocument();
    press(PLAY.pause);
    expect(screen.queryByRole("button", { name: PLAY.pause })).not.toBeInTheDocument();
  });

  it("previews the wet pot, no controls", async () => {
    renderWithProviders(<ClaycoolerPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.getByText("38.0 °C")).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

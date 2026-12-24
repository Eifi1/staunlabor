/**
 * The laser-cooling page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the
 * drawings, every equation explained; dead on the line at first; the coldest tuning, which the cloud reaches; heating
 * above the line; sodium; the check cases' "Set it up"; and the preview. The reader asked for reduced motion, so
 * nothing moves by itself, and time goes on by the button.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { LasercoolingPage, LasercoolingPreview } from "./lasercooling-page";

const L = E.lasercooling;
const S = L.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const says = (text: string) =>
  waitFor(() => expect(screen.getAllByRole("status").map((element) => element.textContent)).toContain(text));
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const scene = () => screen.findByRole("img", { name: L.view_scene });
/** The temperature written on the drawing. */
const warmth = async () => (await scene()).querySelector("text")?.textContent ?? "";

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

describe("cooling with light", () => {
  it("draws the cloud and the charts, every equation explained, dead on the line at first", async () => {
    renderWithProviders(<LasercoolingPage />);
    await scene();
    expect(screen.getByRole("img", { name: L.view_chart })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: L.view_trick })).toBeInTheDocument();
    // Five in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    await says(S.line);
    expect(await warmth()).toBe("10.0 mK");
  });

  it("cools at the coldest tuning to about 184 µK", async () => {
    renderWithProviders(<LasercoolingPage />);
    await scene();
    press(L.play.coldest);
    await says(fill(S.below, { kelvin: "184 µK", speed: "23", time: "0.43" }));
    expect(sliderText(L.play.detuning)).toMatch(/0\.63/);
    press(L.play.skip);
    // Sixty atoms scatter about it by a tenth.
    const shown = await warmth();
    expect(shown).toMatch(/^\d+ µK$/);
    expect(parseInt(shown, 10)).toBeGreaterThan(120);
    expect(parseInt(shown, 10)).toBeLessThan(260);
    press(PLAY.restart);
    expect(await warmth()).toBe("10.0 mK");
  });

  it("heats above the line, says that a hot cloud cools slowly, and where the formula ends close below the line", async () => {
    renderWithProviders(<LasercoolingPage />);
    await scene();
    setSlider(L.play.detuning, "0.5");
    await says(S.above);
    press(L.play.skip);
    expect(parseFloat(await warmth())).toBeGreaterThan(0);
    expect(await warmth()).not.toMatch(/µK/);
    // The cloud stays as hot as it is: below the line again the light hardly gets hold of it.
    press(L.play.coldest);
    await says(S.fast);
    press(PLAY.restart);
    setSlider(L.play.detuning, "-0.05");
    await says(S.near);
  });

  it("takes sodium, a warm cloud again", async () => {
    renderWithProviders(<LasercoolingPage />);
    await scene();
    press(L.play.skip);
    expect(await warmth()).not.toBe("10.0 mK");
    act(() => fireEvent.click(screen.getByRole("radio", { name: L.play.sodium })));
    await waitFor(async () => expect(await warmth()).toBe("10.0 mK"));
    expect(screen.getAllByText(/235/).length).toBeGreaterThan(0);
  });

  it("sets up the case a line's width below the line", async () => {
    renderWithProviders(<LasercoolingPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    await says(fill(S.below, { kelvin: "204 µK", speed: "24", time: "0.83" }));
  });

  it("previews the braking cloud, no controls", async () => {
    renderWithProviders(<LasercoolingPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

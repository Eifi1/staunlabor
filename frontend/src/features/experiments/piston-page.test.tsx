/**
 * Fire from air's page against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the scene, the chart and the trick's
 * chart, every equation explained; at the start a third in a tenth of a second,
 * 128 °C, too cold for cotton's 235 °C; "Just enough" squeezes 5.7 times and
 * lights it, with a flash, char cloth with a glow; the ideal wall's 182 °C; the
 * check cases' "Set it up" for Wikipedia's engine and the slow push; and the
 * preview.
 *
 * The pushes are read for a reader who asked for reduced motion, for whom a
 * push goes straight to its end, so no frame has to be waited for.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { PistonPage, PistonPreview } from "./piston-page";
import { useTried } from "./tried";

const P = E.piston;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
/** The play's line under the controls: how hot the air gets, and whether the tinder catches. */
const status = () =>
  screen
    .getAllByRole("status")
    .find((element) => element.textContent?.includes("°C") && element.textContent?.includes("1/"))?.textContent;
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const scene = () => screen.findByRole("img", { name: P.view_scene });
const said = (kind: "lights" | "cold", values: Record<string, string>) =>
  fill(P.play.status[kind], { tinder: P.play.tinders.cotton, ignition: "235", ...values });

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

describe("fire from air", () => {
  it("draws the piston, the chart and the trick, every equation explained, too cold at first", async () => {
    renderWithProviders(<PistonPage />);
    await scene();
    expect(screen.getByRole("img", { name: P.view_chart })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: P.view_trick })).toBeInTheDocument();
    // Five in the model, one in how it is computed, five check cases.
    expect(legends()).toHaveLength(11);
    expect(status()).toBe(said("cold", { ratio: "3.0", time: "100 ms", peak: "128" }));
    expect(sliderText(P.play.ratio)).toMatch(/^3\.0\b/);
    expect(screen.getByText(P.model.race_numbers)).toBeInTheDocument();
    expect(screen.getByText(P.sweet.numbers)).toBeInTheDocument();
  });

  it("squeezes just enough, 5.7 times in a tenth of a second, and the cotton flashes", async () => {
    renderWithProviders(<PistonPage />);
    await scene();
    press(P.play.enough);
    await waitFor(() => expect(status()).toBe(said("lights", { ratio: "5.7", time: "100 ms", peak: "235" })));
    expect(screen.getByRole("button", { name: P.play.enough })).toBeDisabled();
    expect(screen.queryByText(P.play.flash)).not.toBeInTheDocument();
    press(P.play.push);
    await waitFor(() => expect(screen.getByText(P.play.flash)).toBeInTheDocument());
  });

  it("char cloth needs more and glows once it catches", async () => {
    renderWithProviders(<PistonPage />);
    await scene();
    pick(P.play.tinders.charcloth);
    press(P.play.enough);
    const glowing = fill(P.play.status.lights, {
      ratio: "9.7",
      time: "100 ms",
      peak: "351",
      tinder: P.play.tinders.charcloth,
      ignition: "349",
    });
    await waitFor(() => expect(status()).toBe(glowing));
    press(P.play.push);
    await waitFor(() => expect(screen.getByText(P.play.glow)).toBeInTheDocument());
  });

  it("with a wall that holds the heat in, the third reaches 182 °C", async () => {
    renderWithProviders(<PistonPage />);
    await scene();
    pick(P.play.wall_insulates);
    await waitFor(() => expect(status()).toBe(said("cold", { ratio: "3.0", time: "100 ms", peak: "182" })));
  });

  it("sets up Wikipedia's engine and the slow push", async () => {
    renderWithProviders(<PistonPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(5);
    act(() => fireEvent.click(buttons[0]));
    await waitFor(() => expect(status()).toBe(said("lights", { ratio: "10.0", time: "100 ms", peak: "480" })));
    act(() => fireEvent.click(buttons[4]));
    await waitFor(() => expect(status()).toBe(said("cold", { ratio: "2.0", time: "20 s", peak: "21" })));
  });

  it("previews the push at 25 to 1, no controls", async () => {
    renderWithProviders(<PistonPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

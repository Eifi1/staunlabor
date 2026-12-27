/**
 * The page of the lake that rocks against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; Lake Erie and back; one node and two; a longer
 * lake; the check cases' "Set it up"; and the preview.
 *
 * Read for a reader who asked for reduced motion, so the wind holds the water.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { SeichePage, SeichePreview } from "./seiche-page";

const X = E.seiche;
const S = X.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** With plain blanks: the page sets a number and its unit with one that does not break. */
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent)
    .join(" ")
    .replaceAll("\u00a0", " ");
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const choose = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
/** Types `value` into a slider's number. */
const typeIn = (name: string, unit: string, value: string) => {
  const box = screen.getByRole("textbox", { name: `${name} (${unit})` });
  act(() => fireEvent.change(box, { target: { value } }));
  act(() => fireEvent.blur(box));
};
const scene = () => screen.findByRole("img", { name: X.view_lake });

beforeEach(() => {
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

describe("the lake that rocks", () => {
  it("draws the tilted lake, both shores and the three times, every equation explained", async () => {
    renderWithProviders(<SeichePage />);
    expect(await scene()).toHaveTextContent(X.scene.held);
    for (const name of [X.view_shores, X.view_times]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Five in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(13);
    expect(status()).toContain(fill(S.wind, { period: "62 min", tilt: "6.4 cm" }));
    expect(screen.getByRole("button", { name: X.play.geneva })).toBeDisabled();
  });

  it("takes hours and metres on Lake Erie, and goes back to Lake Geneva", async () => {
    renderWithProviders(<SeichePage />);
    await scene();
    press(X.play.erie);
    expect(sliderText(X.play.length)).toMatch(/^388\b/);
    expect(status()).toContain(fill(S.wind, { period: "15.8 h", tilt: "2.75 m" }));
    expect(screen.getByRole("button", { name: X.play.erie })).toBeDisabled();
    press(X.play.geneva);
    expect(status()).toContain(fill(S.wind, { period: "62 min", tilt: "6.4 cm" }));
  });

  it("says where the tilt is too great for the model, and not before", async () => {
    renderWithProviders(<SeichePage />);
    await scene();
    press(X.play.erie);
    expect(status()).not.toContain(S.steep);
    typeIn(X.play.blow, "m/s", "30");
    expect(status()).toContain(S.steep);
  });

  it("swings with one node and with two, and slower in a longer lake", async () => {
    renderWithProviders(<SeichePage />);
    await scene();
    choose(X.play.one);
    expect(status()).toContain(fill(S.one, { period: "62 min" }));
    choose(X.play.two);
    expect(status()).toContain(fill(S.two, { period: "31 min" }));
    choose(X.play.wind);
    // The field takes whole kilometres.
    typeIn(X.play.length, "km", "145");
    expect(status()).toContain(fill(S.wind, { period: "125 min", tilt: "12.8 cm" }));
  });

  it("sets up the check cases, each with its lake and its start", async () => {
    renderWithProviders(<SeichePage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    expect(screen.getByRole("radio", { name: X.play.two })).toBeChecked();
    act(() => fireEvent.click(buttons[3]));
    expect(screen.getByRole("radio", { name: X.play.wind })).toBeChecked();
    expect(sliderText(X.play.depth)).toMatch(/^19\b/);
    act(() => fireEvent.click(buttons[4]));
    expect(screen.getByRole("radio", { name: X.play.one })).toBeChecked();
  });

  it("previews the tilted lake, no controls", async () => {
    renderWithProviders(<SeichePreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

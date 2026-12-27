/**
 * The Sun on the scales against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the drawings, every
 * equation explained; a weight too light at first, too heavy, and the right one; every system weighed out; Newton's Sun; another
 * distance; a check case set up; the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { WeighsunPage, WeighsunPreview } from "./weighsun-page";

const X = E.weighsun;
const P = X.play;
const plain = (text: string | null) => (text ?? "").replaceAll("\u00a0", " ").replaceAll("\u202f", " ");
/** The words with their values, the no-break spaces as plain ones. */
const fill = (words: string, values: Record<string, string>) =>
  plain(Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), words));
/** The page's own line: the one that says how the beam hangs. */
const status = () =>
  screen
    .getAllByRole("status")
    .map((line) => plain(line.textContent))
    .find((text) => /^(Too light|Too heavy|Balanced)/.test(text));
const type = (label: string, value: string) => {
  const field = screen.getByRole("textbox", { name: label });
  fireEvent.change(field, { target: { value } });
  fireEvent.blur(field);
};
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const scales = () => screen.findByRole("img", { name: X.view_scales });

beforeEach(() => {
  mockExperiments();
});

describe("the Sun on the scales", () => {
  it("draws the scales and the law, every equation explained, the trial weight too light at first", async () => {
    renderWithProviders(<WeighsunPage />);
    await scales();
    expect(screen.getByRole("img", { name: X.view_law })).toBeInTheDocument();
    // Four in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    expect(status()).toBe(fill(P.light, { trial: "666.5", lap: "365.3", unit: P.units.days }));
  });

  it("weighs the Sun by hand, and at the press of a button", async () => {
    renderWithProviders(<WeighsunPage />);
    await scales();
    type(`${P.trial} (${P.units.earths})`, "1331787");
    expect(status()).toBe(fill(P.heavy, { trial: "182.6", lap: "365.3", unit: P.units.days }));
    const sun = fill(P.even.sun, { weight: "333,000", unit: P.units.earths, kg: "1.99 · 10³⁰ kg" });
    type(`${P.trial} (${P.units.earths})`, "332900");
    expect(status()).toBe(sun);
    type(`${P.trial} (${P.units.earths})`, "100000");
    press(P.weigh);
    expect(status()).toBe(sun);
  });

  it("weighs the others too, each with its own words and units", async () => {
    renderWithProviders(<WeighsunPage />);
    await scales();
    const others = [
      ["earth", "1.01", P.units.earths, "6.03 · 10²⁴ kg"],
      ["jupiter", "318", P.units.earths, "1.90 · 10²⁷ kg"],
      ["double", "1.99", P.units.suns, "3.95 · 10³⁰ kg"],
      ["hole", "4,260,000", P.units.suns, "8.47 · 10³⁶ kg"],
    ] as const;
    for (const [system, weight, unit, kg] of others) {
      pick(P.systems[system]);
      expect(status()).toMatch(/^Too/);
      press(P.weigh);
      expect(status()).toBe(fill(P.even[system], { weight, unit, kg }));
    }
    expect(screen.queryByText(P.lighter_tile)).not.toBeInTheDocument();
    pick(P.systems.double);
    expect(screen.getByText(P.lighter_tile)).toBeInTheDocument();
  });

  it("puts Newton's Sun on the scales, and an eighth is left at half the distance", async () => {
    renderWithProviders(<WeighsunPage />);
    await scales();
    press(P.newton);
    expect(status()).toContain("28,700 Earths");
    type(`${P.distance} (${P.units.million_km})`, "74.799");
    press(P.weigh);
    expect(status()).toContain("41,600 Earths");
  });

  it("sets up a check case: the black hole", async () => {
    renderWithProviders(<WeighsunPage />);
    await scales();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    expect(status()).toContain("4,260,000 Suns");
  });

  it("previews the weight growing to the right one, no controls", async () => {
    renderWithProviders(<WeighsunPreview paused />);
    expect(await scales()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

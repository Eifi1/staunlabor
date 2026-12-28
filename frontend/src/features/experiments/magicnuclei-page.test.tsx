/**
 * Numbers that nuclei like, the page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the ladder,
 * the measured chart and the trick's, every equation explained; the coupling's button; every line of the status with a setting that gives
 * it; another element and its ends; "Set it up"; the preview. The button's run is held for reduced motion.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { MagicnucleiPage, MagicnucleiPreview } from "./magicnuclei-page";

const X = E.magicnuclei;
const P = X.play;
const S = P.status;
/** Hard spaces as plain ones, on both sides. */
const plain = (text: string) => text.replace(/\u00a0/g, " ");
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const measured = (name: string, n: number, last: string, next: string) =>
  fill(S.measured, { name, n: String(n), last, next });
const magic = (n: number) => fill(S.magic, { n: String(n) });
const ladder = () => screen.findByRole("img", { name: X.view_ladder });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
/** Whether the page's own line says all of it, in this order: the kit's tiles have status regions of their own. */
const says = (...lines: string[]) =>
  expect(screen.getAllByRole("status").map((region) => plain(region.textContent))).toContain(plain(lines.join(" ")));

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

describe("numbers that nuclei like", () => {
  it("draws the ladder, the measurement and the trick, every equation explained", async () => {
    renderWithProviders(<MagicnucleiPage />);
    const drawing = await ladder();
    expect(drawing).toHaveTextContent("Tin-132");
    expect(drawing).toHaveTextContent("✗ 70");
    expect(screen.getByRole("img", { name: X.view_chart })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_trick })).toBeInTheDocument();
    // Four in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    says(measured("Tin-132", 82, "7.35", "2.40"), magic(82), S.open);
  });

  it("moves the gaps to the magic numbers with the coupling, and back", async () => {
    renderWithProviders(<MagicnucleiPage />);
    const drawing = await ladder();
    press(P.couple);
    expect(sliderText(P.coupling)).toMatch(/^100\b/);
    expect(drawing).toHaveTextContent("✓ 126");
    expect(drawing).not.toHaveTextContent("✗");
    says(measured("Tin-132", 82, "7.35", "2.40"), magic(82), fill(S.closed, { gap: "4.6" }));
    press(P.uncouple);
    expect(sliderText(P.coupling)).toMatch(/^0\b/);
    expect(drawing).toHaveTextContent("✗ 40");
  });

  it("offers to switch the coupling off at every strength but none", async () => {
    renderWithProviders(<MagicnucleiPage />);
    await ladder();
    for (const percent of [50, 120]) {
      setSlider(P.coupling, percent);
      expect(screen.queryByRole("button", { name: P.couple })).not.toBeInTheDocument();
      press(P.uncouple);
      expect(sliderText(P.coupling)).toMatch(/^0\b/);
    }
    expect(screen.getByRole("button", { name: P.couple })).toBeInTheDocument();
  });

  it("calls a small step small and a wrong gap a gap", async () => {
    renderWithProviders(<MagicnucleiPage />);
    await ladder();
    setSlider(P.neutrons, 70);
    press(P.couple);
    says(measured("Tin-120", 70, "9.10", "6.17"), fill(S.small, { gap: "0.7" }));
    press(P.uncouple);
    pick(P.wells.round);
    says(measured("Tin-120", 70, "9.10", "6.17"), fill(S.closed, { gap: "8.5" }));
  });

  it("takes another element from its first magic number, neutron by neutron", async () => {
    renderWithProviders(<MagicnucleiPage />);
    await ladder();
    pick(X.elements.calcium);
    press(P.couple);
    says(measured("Calcium-40", 20, "15.64", "8.36"), magic(20), fill(S.closed, { gap: "7.3" }));
    press(P.give);
    says(measured("Calcium-41", 21, "8.36", "11.48"), S.open);
    setSlider(P.neutrons, 17);
    expect(screen.getByRole("button", { name: P.take })).toBeDisabled();
    setSlider(P.neutrons, 35);
    expect(screen.getByRole("button", { name: P.give })).toBeDisabled();
  });

  it("sets up lead-208 from its check case", async () => {
    renderWithProviders(<MagicnucleiPage />);
    await ladder();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    expect(screen.getByRole("radio", { name: X.elements.lead })).toBeChecked();
    says(measured("Lead-208", 126, "7.37", "3.94"), magic(126), fill(S.closed, { gap: "2.7" }));
  });

  it("previews the ladder, no controls", async () => {
    renderWithProviders(<MagicnucleiPreview paused />);
    expect(await ladder()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

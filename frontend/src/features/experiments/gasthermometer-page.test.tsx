/**
 * The page of the gas thermometer against a mocked engine whose defaults are the real engine's (`src/test/experiments.ts`):
 * the views, every equation explained; the flask at every stretch of its line; another gas, a denser filling, no error of
 * reading and new luck; the check cases' "Set it up"; the film; and the preview.
 *
 * But for the film the page is read for a reader who asked for reduced motion.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { GasthermometerPage, GasthermometerPreview } from "./gasthermometer-page";
import { useTried } from "./tried";

const G = E.gasthermometer;
const P = G.play;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const flask = () => screen.findByRole("img", { name: G.view_flask });
/** One of the page's status lines says it (the notice that nobody has checked it is one too). */
const says = (stretch: string, zero: string) =>
  waitFor(() =>
    expect(screen.getAllByRole("status").map((status) => status.textContent)).toContain(`${stretch} ${zero}`),
  );
const NITROGEN = fill(P.zero_errors, { zero: "−272.9", spread: "5.3" });

function reduceMotion(reduced: boolean) {
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: reduced && query === "(prefers-reduced-motion: reduce)",
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  }));
}

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
  reduceMotion(true);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("the gas thermometer", () => {
  it("draws the flask, the lines and their ends, every equation explained", async () => {
    renderWithProviders(<GasthermometerPage />);
    await flask();
    for (const name of [G.view_lines, G.view_zeros, G.view_thin])
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Five in the background, six check cases.
    expect(legends()).toHaveLength(11);
    // The still picture stands at −100 °C, below the baths.
    await says(P.status.extended, NITROGEN);
  });

  it("says where on its line the flask is, down to its end", async () => {
    renderWithProviders(<GasthermometerPage />);
    await flask();
    setSlider(P.look, "20");
    await says(P.status.measured, NITROGEN);
    setSlider(P.look, "-200");
    await says(fill(P.status.condensed, { boils: "−196" }), NITROGEN);
    setSlider(P.look, "-273");
    await says(P.status.nothing, NITROGEN);
  });

  it("points straight at the gas's own end once nothing is misread, and carbon dioxide's lies off when dense", async () => {
    renderWithProviders(<GasthermometerPage />);
    await flask();
    setSlider(P.error, "0");
    await says(P.status.extended, fill(P.zero_exact, { zero: "−272.4" }));
    expect(screen.getByRole("button", { name: P.again })).toBeDisabled();
    act(() => fireEvent.click(screen.getByText(P.gases.dioxide)));
    setSlider(P.fill, "5");
    await says(fill(P.status.condensed, { boils: "−79" }), fill(P.zero_exact, { zero: "−256.0" }));
  });

  it("throws new errors of reading", async () => {
    renderWithProviders(<GasthermometerPage />);
    await flask();
    const before = screen.getByTestId("read-nitrogen").getAttribute("cx");
    act(() => fireEvent.click(screen.getByRole("button", { name: P.again })));
    await says(P.status.extended, fill(P.zero_errors, { zero: "−270.1", spread: "5.3" }));
    expect(screen.getByTestId("read-nitrogen").getAttribute("cx")).not.toBe(before);
  });

  it("sets up Regnault's nitrogen, read without error at the ice", async () => {
    renderWithProviders(<GasthermometerPage />);
    await flask();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    await says(P.status.measured, fill(P.zero_exact, { zero: "−272.4" }));
    expect(sliderText(P.fill)).toMatch(/^1\.01/);
  });

  it("cools the flask where motion is welcome", async () => {
    reduceMotion(false);
    renderWithProviders(<GasthermometerPage />);
    await flask();
    const first = screen.getByTestId("molecule").getAttribute("cx");
    await waitFor(() => expect(screen.getByTestId("molecule").getAttribute("cx")).not.toBe(first), {
      timeout: 60_000,
    });
  }, 180_000);

  it("previews the flask, no controls", async () => {
    renderWithProviders(<GasthermometerPreview paused />);
    expect(await flask()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

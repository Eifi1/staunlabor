/**
 * The page on why the Sun does not go out against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; the Sun's middle against as
 * much of people; the edge of the core; hot, dense and rich in hydrogen, where it gives more than
 * people; the check cases' "Set it up"; and the preview.
 *
 * Read for a reader who asked for reduced motion, so the first pair stands at its turn.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { FusionPage, FusionPreview } from "./fusion-page";

const X = E.fusion;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent)
    .join(" ");
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const view = () => screen.findByRole("img", { name: X.view_hill });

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

describe("why the Sun does not go out", () => {
  it("draws the hill, the energies and the heat, every equation explained", async () => {
    renderWithProviders(<FusionPage />);
    await view();
    expect(screen.getByRole("img", { name: X.view_peak })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_heat })).toBeInTheDocument();
    // Five in the mathematical background, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    expect(screen.getByText(X.sweet.cold)).toBeInTheDocument();
  });

  it("starts at the Sun's middle, which gives less heat than people", async () => {
    renderWithProviders(<FusionPage />);
    await view();
    expect(status()).toContain(fill(X.play.status.less, { watts: "181", times: "6.5", wait: "6" }));
  });

  it("goes to the edge of the core and back, and makes the middle hotter", async () => {
    renderWithProviders(<FusionPage />);
    await view();
    press(X.play.edge);
    expect(sliderText(X.play.density)).toMatch(/40/);
    expect(status()).toContain(fill(X.play.status.less, { watts: "6.9", times: "170", wait: "80" }));
    press(X.play.hot);
    expect(sliderText(X.play.density)).toMatch(/162/);
    expect(status()).toContain(fill(X.play.status.less, { watts: "447", times: "2.6", wait: "2.4" }));
    press(X.play.centre);
    expect(sliderText(X.play.temp)).toMatch(/15\.7/);
  });

  it("gives more heat than people only when hot, dense and rich in hydrogen", async () => {
    renderWithProviders(<FusionPage />);
    await view();
    setSlider(X.play.temp, "20");
    setSlider(X.play.density, "200");
    setSlider(X.play.hydrogen, "75");
    expect(status()).toContain(
      fill(X.play.status.more, { watts: "WATTS", times: "2.8", wait: "0.9" }).split("WATTS")[1],
    );
  });

  it("sets up the lecture's gas", async () => {
    renderWithProviders(<FusionPage />);
    await view();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    await waitFor(() => expect(sliderText(X.play.density)).toMatch(/100/));
    expect(status()).toContain(fill(X.play.status.less, { watts: "125", times: "9.4", wait: "7.9" }));
  });

  it("previews the pairs, no controls", async () => {
    renderWithProviders(<FusionPreview paused />);
    expect(await view()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

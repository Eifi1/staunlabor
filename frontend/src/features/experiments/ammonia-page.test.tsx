/**
 * The page of bread from the air against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the drawings, every equation explained; too
 * cold at the start, too hot, and the best temperature the button sets; more pressure
 * and more time; the check cases' "Set it up"; the gas's way over the iron; and the
 * preview.
 *
 * Read for a reader who asked for reduced motion, so the clock stands until Start is
 * pressed.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { AmmoniaPage, AmmoniaPreview } from "./ammonia-page";

const X = E.ammonia;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const said = (key: keyof typeof X.play.status, share: string, most: string) =>
  fill(X.play.status[key], { share, most });
const status = () => screen.getAllByRole("status").find((element) => element.textContent?.includes("%"))?.textContent;
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const gas = () => screen.findByRole("img", { name: X.view_gas });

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

describe("bread from the air", () => {
  it("draws the gas, the temperatures, the times and the measurements, every equation explained, too cold at first", async () => {
    renderWithProviders(<AmmoniaPage />);
    await gas();
    for (const name of [X.view_warmth, X.view_times, X.view_measured]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // Five in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(13);
    expect(sliderText(X.play.celsius)).toMatch(/^350\b/);
    expect(status()).toBe(said("cold", "6.3", "52.5"));
  });

  it("is too hot at 600 °C, and the button finds the best temperature", async () => {
    renderWithProviders(<AmmoniaPage />);
    await gas();
    setSlider(X.play.celsius, "600");
    await waitFor(() => expect(status()).toBe(said("hot", "8.8", "8.8")));
    press(X.play.best);
    await waitFor(() => expect(sliderText(X.play.celsius)).toMatch(/^493\b/));
    expect(status()).toBe(said("best", "17.1", "19.8"));
    expect(screen.getByRole("button", { name: X.play.best })).toBeDisabled();
  });

  it("sets up the check cases: a thousand atmospheres, and the iron of 1928", async () => {
    renderWithProviders(<AmmoniaPage />);
    await gas();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[2]));
    await waitFor(() => expect(sliderText(X.play.atm)).toMatch(/^1,?000\b/));
    act(() => fireEvent.click(buttons[5]));
    await waitFor(() => expect(sliderText(X.play.contact)).toMatch(/^0\.36\b/));
    expect(status()).toContain("26.4");
  });

  it("takes the gas over the iron once it is started, and fresh gas after a change", async () => {
    renderWithProviders(<AmmoniaPage />);
    await gas();
    const fresh = fill(X.scene.time, { s: "0.00", all: "0.20" });
    expect(screen.getByText(fresh)).toBeInTheDocument();
    press("Start");
    await waitFor(() => expect(screen.queryByText(fresh)).not.toBeInTheDocument(), { timeout: 60_000 });
    setSlider(X.play.celsius, "500");
    press("Pause");
    await waitFor(() => expect(sliderText(X.play.celsius)).toMatch(/^500\b/));
    expect(Number(/ammonia: ([\d.]+) %/.exec(document.body.textContent ?? "")?.[1])).toBeLessThan(17);
  }, 180_000);

  it("previews the gas, no controls", async () => {
    renderWithProviders(<AmmoniaPreview paused />);
    expect(await gas()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

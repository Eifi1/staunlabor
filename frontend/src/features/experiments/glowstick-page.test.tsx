/**
 * The page of cold slows the glow against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the drawings, every equation explained; the hot
 * stick ahead, both level, the cold one ahead, the hot one burnt out, both dark; two
 * alike; the check cases' "Set it up"; the time running; and the preview.
 *
 * Read for a reader who asked for reduced motion, so the clock stands until Start is
 * pressed.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { GlowstickPage, GlowstickPreview } from "./glowstick-page";

const X = E.glowstick;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent)
    .find((text) => text?.includes("stick"));
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const scene = () => screen.findByRole("img", { name: X.view_sticks });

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

describe("cold slows the glow", () => {
  it("draws the sticks, the time, the tail and the measurement, every equation explained, the hot one ahead", async () => {
    renderWithProviders(<GlowstickPage />);
    await scene();
    for (const name of [X.view_time, X.view_tail, X.view_measured]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // Four in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    expect(sliderText(X.play.right_c)).toMatch(/^60\b/);
    expect(status()).toBe(fill(X.play.status.warm, { times: "80" }));
  });

  it("goes to the minute both are level, then the cold one leads, the hot one burns out, both go dark", async () => {
    renderWithProviders(<GlowstickPage />);
    await scene();
    press(X.play.level);
    await waitFor(() => expect(status()).toBe(X.play.status.level));
    expect(sliderText(X.play.minutes)).toMatch(/^47\b/);
    setSlider(X.play.minutes, String(Math.log10(60)));
    // The slider is logarithmic: its own position is the kit's affair, so the time is typed.
    const typed = screen
      .getAllByRole("textbox")
      .find((box) => box.getAttribute("aria-label")?.includes(X.play.minutes)) as HTMLInputElement;
    const type = (value: string) =>
      act(() => {
        fireEvent.change(typed, { target: { value } });
        fireEvent.blur(typed);
      });
    type("60");
    await waitFor(() => expect(status()).toBe(fill(X.play.status.cool, { times: "3.3" })));
    type("300");
    await waitFor(() => expect(status()).toBe(fill(X.play.status.burnt, { light: "11" })));
    type("5000");
    await waitFor(() => expect(status()).toBe(X.play.status.dark));
  });

  it("finds two sticks of the same temperature equally bright, with no minute to go to", async () => {
    renderWithProviders(<GlowstickPage />);
    await scene();
    setSlider(X.play.left_c, "60");
    await waitFor(() => expect(status()).toMatch(/equally warm/));
    expect(screen.getByRole("button", { name: X.play.level })).toBeDisabled();
  });

  it("sets up the check cases: Clark's energy, and milk", async () => {
    renderWithProviders(<GlowstickPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    await waitFor(() => expect(sliderText(X.play.energy_kj)).toMatch(/^50\.0\b/));
    act(() => fireEvent.click(buttons[4]));
    await waitFor(() => expect(sliderText(X.play.energy_kj)).toMatch(/^66\.7\b/));
    expect(sliderText(X.play.left_c)).toMatch(/^4\b/);
  });

  it("lets the time run once it is started, and starts over", async () => {
    renderWithProviders(<GlowstickPage />);
    await scene();
    const first = fill(X.scene.time, { time: fill(X.time.min, { n: "1.0" }) });
    expect(screen.getByText(first)).toBeInTheDocument();
    press("Start");
    await waitFor(() => expect(screen.queryByText(first)).not.toBeInTheDocument(), { timeout: 60_000 });
    press("Pause");
    press("Start again");
    await waitFor(() => expect(sliderText(X.play.minutes)).toMatch(/^1\b/));
  }, 180_000);

  it("previews the sticks, no controls", async () => {
    renderWithProviders(<GlowstickPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

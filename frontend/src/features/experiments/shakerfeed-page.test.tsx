/**
 * Shaken uphill, the page against the engine's defaults (`src/test/experiments.ts`): the bowl, the lens and the charts, every equation
 * explained; the sentence for each way the part can go; a swing that gives way to a quicker shake; a check case by "Set it up"; the clock
 * that runs; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { ShakerfeedPage, ShakerfeedPreview } from "./shakerfeed-page";

const X = E.shakerfeed;
const P = X.play;
/** Hard spaces as plain ones, on both sides. */
const plain = (text: string) => text.replace(/\u00a0/g, " ");
const bowl = () => screen.findByRole("img", { name: X.view_bowl });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
/** Whether the page's own line says so: the kit's tiles have status regions of their own. */
const says = (status: string, speed: string, climb: string, deg = "") =>
  expect(screen.getAllByRole("status").map((region) => plain(region.textContent))).toContain(
    plain(`${status.replace("{{speed}}", speed)} ${climb.replace("{{deg}}", deg)}`),
  );

function motion(reduced: boolean) {
  // jsdom has no matchMedia; here it answers as the browser of a reader who did or did not ask for reduced motion.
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
  mockExperiments();
  motion(true);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("shaken uphill", () => {
  it("draws the bowl, the lens and the charts, every equation explained", async () => {
    renderWithProviders(<ShakerfeedPage />);
    expect(plain((await bowl()).textContent)).toContain("13.8 mm/s");
    for (const name of [X.view_lens, X.view_shake, X.view_direction]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // Four in the background, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    says(P.status.slide, "13.8", P.climb.to, "7.3");
  });

  it("goes down shaken along the track, hops with a wide swing, and slides again", async () => {
    renderWithProviders(<ShakerfeedPage />);
    await bowl();
    press(P.shakes.along);
    says(P.status.down, "10.8", P.climb.none);
    press(P.shakes.hop);
    says(P.status.hop, "127.0", P.climb.all);
    press(P.shakes.slide);
    says(P.status.slide, "13.8", P.climb.to, "7.3");
  });

  it("gets on along the level, but not shaken along it, and sticks where the shaking is weak", async () => {
    renderWithProviders(<ShakerfeedPage />);
    await bowl();
    setSlider(P.slope_deg, 0);
    says(P.status.slide_level, "22.6", P.climb.to, "7.3");
    setSlider(P.shake_deg, 0);
    says(P.status.nowhere, "", P.climb.none);
    setSlider(P.swing_mm, 0.05);
    setSlider(P.rate_hz, 25);
    says(P.status.still, "", P.climb.none);
  });

  it("narrows the swing where a quicker shake would make a hop outlast it", async () => {
    renderWithProviders(<ShakerfeedPage />);
    await bowl();
    press(P.shakes.hop);
    expect(sliderText(P.swing_mm)).toMatch(/^0\.50/);
    setSlider(P.rate_hz, 100);
    expect(sliderText(P.swing_mm)).toMatch(/^0\.16/);
  });

  it("sets up the paper's track on which the part slips back", async () => {
    renderWithProviders(<ShakerfeedPage />);
    await bowl();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    expect(sliderText(P.friction)).toMatch(/^0\.23/);
    expect(plain((await bowl()).textContent)).toContain("6.1 mm/s");
  });

  it("runs once it is started", { timeout: 180_000 }, async () => {
    renderWithProviders(<ShakerfeedPage />);
    const still = await bowl();
    const before = still.innerHTML;
    press("Run");
    await waitFor(() => expect(still.innerHTML).not.toBe(before), { timeout: 60_000 });
  });

  it("previews the bowl, no controls", async () => {
    renderWithProviders(<ShakerfeedPreview paused />);
    expect(await bowl()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

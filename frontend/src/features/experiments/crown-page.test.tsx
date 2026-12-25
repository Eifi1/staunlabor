/**
 * The crown's page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the drawings,
 * every equation explained; level in air, risen under water; pure gold, air on it, and tungsten, which the balance
 * misses; the check cases' "Set it up"; and the preview.
 *
 * For a reader who asked for reduced motion the tank is up at once, so no frame has to be waited for.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { CrownPage, CrownPreview } from "./crown-page";

const X = E.crown;
const S = X.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent)
    .join(" ");
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const scene = () => screen.findByRole("img", { name: X.view_scene });
const RISEN = fill(S.rises, { mm: "63", g: "13.0" });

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

describe("the crown in water", () => {
  it("draws the balance, the water's edge and the trick, every equation explained, level in air", async () => {
    renderWithProviders(<CrownPage />);
    await scene();
    expect(screen.getByRole("img", { name: X.view_level })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_trick })).toBeInTheDocument();
    // Four in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    expect(status()).toContain(fill(S.dry, { mass: "1,000" }));
    expect(screen.getByText(`${X.scene.crown} 1,000.0 g`)).toBeInTheDocument();
  });

  it("lets the crown rise under water, 13.0 g lighter than the gold, and comes level again in air", async () => {
    renderWithProviders(<CrownPage />);
    await scene();
    press(X.play.in);
    expect(status()).toContain(RISEN);
    expect(screen.getByText(`${X.scene.crown} 935.2 g`)).toBeInTheDocument();
    expect(screen.getByText(`${X.scene.gold} 948.2 g`)).toBeInTheDocument();
    press(X.play.out);
    expect(status()).toContain(fill(S.dry, { mass: "1,000" }));
  });

  it("stays level for pure gold, and is misled by the air on it", async () => {
    renderWithProviders(<CrownPage />);
    await scene();
    press(X.play.in);
    setSlider(X.play.share, 0);
    expect(status()).toContain(S.same);
    setSlider(X.play.air, 5);
    expect(status()).toContain(fill(S.rises_air, { mm: "25" }));
  });

  it("does not notice tungsten", async () => {
    renderWithProviders(<CrownPage />);
    await scene();
    press(X.play.in);
    pick(X.metals.tungsten);
    expect(status()).toContain(S.hidden);
    expect(screen.getAllByText(X.play.never)).toHaveLength(2);
  });

  it("sets the check cases up under water", async () => {
    renderWithProviders(<CrownPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    expect(status()).toContain(S.hidden);
    expect(sliderText(X.play.share)).toMatch(/^100/);
    act(() => fireEvent.click(buttons[0]));
    expect(status()).toContain(RISEN);
  });

  it("previews the balance, no controls", async () => {
    renderWithProviders(<CrownPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

/**
 * No cushion in the woodpecker's head, the page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`):
 * the blow, the two brains and the charts, every equation explained; the sentence for a stiff and for a cushioned head; the three
 * buttons; a check case by "Set it up"; the blow begun and, for a reader who asked for reduced motion, straight at its end; the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { WoodpeckerPage, WoodpeckerPreview } from "./woodpecker-page";

const X = E.woodpecker;
const P = X.play;
/** Hard spaces as plain ones, on both sides. */
const plain = (text: string) => text.replace(/\u00a0/g, " ");
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const scene = () => screen.findByRole("img", { name: X.view_peck });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
/** Whether the page's own line says so: the kit's tiles have status regions of their own. */
const says = (line: string, values: Record<string, string>) =>
  expect(screen.getAllByRole("status").map((region) => plain(region.textContent))).toContain(plain(fill(line, values)));
const STIFF = { stop: "3.7", slowing: "165", brain: "33", share: "26", human: "120", depth: "8.9" };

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

describe("no cushion in the woodpecker's head", () => {
  it("draws the blow, the brains and the charts, every equation explained", async () => {
    renderWithProviders(<WoodpeckerPage />);
    await scene();
    for (const name of [X.view_brains, X.view_slowing, X.view_length]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // Five in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    says(P.status.stiff, STIFF);
  });

  it("spares the brain with a cushion only until the hole is as deep again", async () => {
    renderWithProviders(<WoodpeckerPage />);
    await scene();
    press(P.heads.cushion);
    says(P.status.cushion, {
      stop: "4.7",
      slowing: "128",
      brain: "33",
      share: "20",
      human: "93",
      depth: "7.0",
      stiff: "8.9",
    });
    press(P.heads.as_deep);
    says(P.status.cushion, { ...STIFF, stop: "4.7", stiff: "11.5" });
    press(P.heads.stiff);
    says(P.status.stiff, STIFF);
  });

  it("doubles the deceleration at twice the speed", async () => {
    renderWithProviders(<WoodpeckerPage />);
    await scene();
    setSlider(P.speed_ms, 7.6);
    says(P.status.stiff, { ...STIFF, slowing: "329", share: "52", human: "239", depth: "17.9" });
  });

  it("sets up the hardest blow filmed", async () => {
    renderWithProviders(<WoodpeckerPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    expect(sliderText(P.speed_ms)).toMatch(/^8\.7/);
    says(P.status.stiff, { ...STIFF, slowing: "377", share: "60", human: "274", depth: "20.5" });
  });

  it("begins the blow before the beak touches, and stays at the deepest point for reduced motion", async () => {
    renderWithProviders(<WoodpeckerPage />);
    const still = await scene();
    press(P.strike);
    expect(plain(still.textContent)).toContain("8.9 mm");
    motion(false);
    press(P.strike);
    expect(plain(still.textContent)).toContain("0.0 mm");
  });

  it("previews the blow, no controls", async () => {
    renderWithProviders(<WoodpeckerPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

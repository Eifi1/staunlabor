/**
 * The curling stone's page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the
 * drawings, every equation explained; the stone with its friction half, all and only at the back; pushed the wrong
 * way; turned fast enough to reach the real ones; the glass, which goes to the other side; the check cases' "Set it
 * up"; and the preview.
 *
 * Read for a reader who asked for reduced motion, so nothing slides before it is let go.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { CurlingPage, CurlingPreview } from "./curling-page";

const X = E.curling;
const S = X.play.status;
const REAL = { low: "70", high: "130" };
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent)
    .join(" ");
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const scene = () => screen.findByRole("img", { name: X.view_scene_stone });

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

describe("the curling stone and the glass", () => {
  it("draws the way, the ring and the limit, every equation explained", async () => {
    renderWithProviders(<CurlingPage />);
    await scene();
    for (const name of [X.view_ring, X.view_trick]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Three in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    expect(status()).toContain(`${fill(S.stone_right, { cm: "12.7" })} ${fill(S.less, REAL)}`);
  });

  it("goes farther the more the ice brakes at the back, and not as far as real ones", async () => {
    renderWithProviders(<CurlingPage />);
    await scene();
    setSlider(X.play.back, 100);
    expect(status()).toContain(fill(S.stone_right, { cm: "25.4" }));
    pick(X.play.point);
    expect(status()).toContain(`${fill(S.stone_right, { cm: "41.9" })} ${fill(S.less, REAL)}`);
    expect(screen.getByRole("slider", { name: X.play.back })).toBeDisabled();
  });

  it("reaches the real ones, and passes them, only with many turns", async () => {
    renderWithProviders(<CurlingPage />);
    await scene();
    setSlider(X.play.back, 100);
    setSlider(X.play.rpm, 30);
    expect(status()).toContain(fill(S.reached, { turns: "10.1" }));
    pick(X.play.point);
    expect(status()).toContain(S.beyond);
  });

  it("goes straight without a turn or with equal friction, and to the glass's side with more in front", async () => {
    renderWithProviders(<CurlingPage />);
    await scene();
    setSlider(X.play.back, 0);
    expect(status()).toContain(S.even_stone);
    setSlider(X.play.back, -50);
    expect(status()).toContain(`${fill(S.stone_left, { cm: "12.7" })} ${S.against_stone}`);
    setSlider(X.play.rpm, 0);
    expect(status()).toContain(S.still_stone);
  });

  it("sends the glass to the other side, and straight on when it cannot lean", async () => {
    renderWithProviders(<CurlingPage />);
    await scene();
    pick(X.play.glass);
    expect(screen.getByRole("img", { name: X.view_scene_glass })).toBeInTheDocument();
    expect(status()).toContain(`${fill(S.glass_left, { cm: "5.9" })} ${S.against_glass}`);
    pick(X.play.ccw);
    expect(status()).toContain(fill(S.glass_right, { cm: "5.9" }));
    setSlider(X.play.height, 0);
    expect(status()).toContain(S.even_glass);
  });

  it("sets up the check at the rearmost point", async () => {
    renderWithProviders(<CurlingPage />);
    await scene();
    const cases = screen.getAllByRole("button", { name: new RegExp(E.checks.set_up) });
    expect(cases).toHaveLength(6);
    act(() => fireEvent.click(cases[5]));
    expect(status()).toContain(fill(S.stone_right, { cm: "5.6" }));
  });

  it("shows only the way in the preview", async () => {
    renderWithProviders(<CurlingPreview paused />);
    await scene();
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.queryByRole("slider")).toBeNull();
  });
});

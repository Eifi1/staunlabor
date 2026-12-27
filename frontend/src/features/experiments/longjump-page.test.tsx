/**
 * The page of the long jump's angle against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; the jump at 45 degrees, at the best angle, near it
 * and flatter; another jumper and a faster one; the check cases' "Set it up"; and the preview.
 *
 * Read for a reader who asked for reduced motion, so the jumper hangs in his flight.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { LongjumpPage, LongjumpPreview } from "./longjump-page";

const X = E.longjump;
const S = X.play.status;
/** A line of the catalogue with its values, its hard spaces plain, as `plain` makes the page's. */
const plain = (text: string) => text.replaceAll("\u00a0", " ");
const fill = (line: string, values: Record<string, string>) =>
  plain(Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line));
/** Every status region's words: the kit's tiles have empty ones of their own. */
const status = () =>
  plain(
    screen
      .getAllByRole("status")
      .map((element) => element.textContent)
      .join(" "),
  );
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const scene = () => screen.findByRole("img", { name: X.view_scene });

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

describe("the long jump's angle", () => {
  it("draws the jump at 45 degrees, the chart and the trick, every equation explained", async () => {
    renderWithProviders(<LongjumpPage />);
    const drawn = plain((await scene()).textContent ?? "");
    for (const name of [X.view_chart, X.view_trick]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Three in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(10);
    expect(status()).toContain(fill(S.steep, { v: "4.3", deg: "20.8", best_v: "9.5", m: "2.60", best: "7.92" }));
    expect(drawn).toContain(fill(X.scene.own, { deg: "45.0", m: "2.60" }));
    expect(drawn).toContain(fill(X.scene.best, { deg: "20.8", m: "7.92" }));
    expect(drawn).toContain(fill(X.scene.held, { m: "10.11" }));
  });

  it("gets no farther than at the best angle, less far when flatter, and says when it is near", async () => {
    renderWithProviders(<LongjumpPage />);
    await scene();
    press(X.play.take_best);
    expect(status()).toContain(fill(S.best, { m: "7.92", deg: "20.8" }));
    setSlider(X.play.angle, 21.8);
    expect(status()).toContain(fill(S.near, { m: "7.90", best: "7.92", deg: "20.8" }));
    setSlider(X.play.angle, 10);
    expect(status()).toContain(fill(S.flat, { up: "1.7", deg: "20.8", best_up: "3.4", m: "6.11", best: "7.92" }));
    press(X.play.take_school);
    expect(status()).toContain("2.60");
  });

  it("gains more from speed than from the angle", async () => {
    renderWithProviders(<LongjumpPage />);
    await scene();
    setSlider(X.play.pace, 101);
    press(X.play.take_best);
    expect(status()).toContain(fill(S.best, { m: "8.05", deg: "20.9" }));
  });

  it("sets up the checks of the second and the third jumper", async () => {
    renderWithProviders(<LongjumpPage />);
    await scene();
    const cases = screen.getAllByRole("button", { name: new RegExp(E.checks.set_up) });
    act(() => fireEvent.click(cases[1]));
    expect(status()).toContain(fill(S.best, { m: "8.67", deg: "21.5" }));
    act(() => fireEvent.click(cases[2]));
    expect(status()).toContain(fill(S.best, { m: "7.09", deg: "25.4" }));
  });

  it("shows only the best jump in the preview", async () => {
    renderWithProviders(<LongjumpPreview paused />);
    const drawn = plain((await scene()).textContent ?? "");
    expect(drawn).toContain(fill(X.scene.own, { deg: "20.8", m: "7.92" }));
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.queryByRole("slider")).toBeNull();
  });
});

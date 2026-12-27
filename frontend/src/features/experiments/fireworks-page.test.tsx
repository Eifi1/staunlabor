/**
 * The page of the ball of sparks against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; the burst with and without air, unequal stars, a
 * slow shell the air dents, another shell with its fitting speed; the check cases' "Set it up"; and the preview.
 *
 * Read for a reader who asked for reduced motion, so the ball stands open.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { FireworksPage, FireworksPreview } from "./fireworks-page";

const X = E.fireworks;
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
const scene = () => screen.findByRole("img", { name: X.view_scene });
const pick = (name: RegExp) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const air = () => act(() => fireEvent.click(screen.getByRole("switch", { name: new RegExp(X.play.air) })));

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

describe("the ball of sparks", () => {
  it("draws the burst, the chart over the time and the trick, every equation explained", async () => {
    renderWithProviders(<FireworksPage />);
    const drawn = plain((await scene()).textContent ?? "");
    for (const name of [X.view_chart, X.view_trick]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Two in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(9);
    expect(status()).toContain(fill(S.round, { wide: "154.5", high: "154.5", fall: "8.5" }));
    // Three quarters of 1.9 s.
    expect(drawn).toContain(fill(X.scene.after, { s: "1.4" }));
  });

  it("stays round without air, and grows far wider", async () => {
    renderWithProviders(<FireworksPage />);
    await scene();
    air();
    expect(status()).toContain(fill(S.free, { wide: "368.6", high: "368.6", fall: "17.7" }));
  });

  it("says how unequal stars end, with the air and without it", async () => {
    renderWithProviders(<FireworksPage />);
    await scene();
    setSlider(X.play.scatter, 30);
    const free = { near: "129", far: "239" };
    expect(status()).toContain(
      fill(S.scattered_air, { near: "63", far: "88", free_near: free.near, free_far: free.far }),
    );
    air();
    expect(status()).toContain(fill(S.scattered_free, free));
  });

  it("takes the speed that fits another shell, and is dented when the shell outruns its stars", async () => {
    renderWithProviders(<FireworksPage />);
    await scene();
    pick(/^7\s+cm$/);
    expect(status()).toContain(fill(S.round, { wide: "54.0", high: "53.7", fall: "6.8" }));
    setSlider(X.play.drift, 40);
    expect(status()).toContain(fill(S.dented, { wide: "33.2", high: "45.1", fall: "7.1" }));
  });

  it("goes back to the fitting speed", async () => {
    renderWithProviders(<FireworksPage />);
    await scene();
    const fits = () =>
      screen.getByRole("button", { name: (name) => plain(name) === fill(X.play.take_fit, { v: "97" }) });
    expect(fits()).toBeDisabled();
    setSlider(X.play.speed, 40);
    act(() => fireEvent.click(fits()));
    expect(status()).toContain("154.5");
  });

  it("sets up the check of the flying shell", async () => {
    renderWithProviders(<FireworksPage />);
    await scene();
    const cases = screen.getAllByRole("button", { name: new RegExp(E.checks.set_up) });
    act(() => fireEvent.click(cases[5]));
    expect(screen.getByRole("slider", { name: X.play.drift })).toHaveValue("30");
    expect(status()).toContain(fill(S.free, { wide: "368.6", high: "368.6", fall: "17.7" }));
  });

  it("shows only the burst in the preview", async () => {
    renderWithProviders(<FireworksPreview paused />);
    await scene();
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.queryByRole("slider")).toBeNull();
  });
});

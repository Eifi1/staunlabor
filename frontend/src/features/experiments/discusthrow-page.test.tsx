/**
 * The page of the discus against the wind against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; the throw with the wind ahead, behind and still, a
 * steep one the head wind harms, the best throws; the check cases' "Set it up"; and the preview.
 *
 * Read for a reader who asked for reduced motion, so the disc stands on its way.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { DiscusthrowPage, DiscusthrowPreview } from "./discusthrow-page";

const X = E.discusthrow;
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

describe("the discus against the wind", () => {
  it("draws the throw, the chart over the wind and the trick, every equation explained", async () => {
    renderWithProviders(<DiscusthrowPage />);
    const drawn = plain((await scene()).textContent ?? "");
    for (const name of [X.view_chart, X.view_trick]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Three in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(10);
    expect(status()).toContain(fill(S.ahead_more, { m: "70.7", still: "66.5" }));
    for (const line of [fill(X.scene.own, { m: "70.7" }), fill(X.scene.still, { m: "66.5" })])
      expect(drawn).toContain(line);
    expect(drawn).toContain(fill(X.scene.turned, { m: "63.3" }));
    expect(drawn).toContain(fill(X.scene.ahead, { v: "5.0" }));
  });

  it("flies less far with the wind behind, and names one way alone in still air", async () => {
    renderWithProviders(<DiscusthrowPage />);
    await scene();
    setSlider(X.play.wind, -5);
    expect(status()).toContain(fill(S.behind_less, { m: "63.3", still: "66.5" }));
    setSlider(X.play.wind, 0);
    expect(status()).toContain(fill(S.calm, { m: "66.5" }));
    const drawn = plain((await scene()).textContent ?? "");
    expect(drawn).toContain(fill(X.scene.own_still, { m: "66.5" }));
    expect(drawn).not.toContain(fill(X.scene.turned, { m: "66.5" }));
  });

  it("is harmed by a head wind when it is thrown steeply, and carried by a tail wind", async () => {
    renderWithProviders(<DiscusthrowPage />);
    await scene();
    setSlider(X.play.wind, 10);
    setSlider(X.play.release, 60);
    setSlider(X.play.tilt, 60);
    expect(status()).toContain(fill(S.ahead_less, { m: "22.0", still: "46.9", best: "78.4" }));
    setSlider(X.play.wind, -10);
    expect(status()).toContain(fill(S.behind_more, { m: "59.3", still: "46.9" }));
  });

  it("takes the best throw for the wind, and the best for still air", async () => {
    renderWithProviders(<DiscusthrowPage />);
    await scene();
    setSlider(X.play.wind, 10);
    press(X.play.take_best);
    expect(status()).toContain(fill(S.ahead_more, { m: "78.4", still: "63.3" }));
    press(X.play.take_still);
    expect(status()).toContain(fill(S.ahead_more, { m: "72.9", still: "66.9" }));
  });

  it("sets up the check of the tail wind", async () => {
    renderWithProviders(<DiscusthrowPage />);
    await scene();
    const cases = screen.getAllByRole("button", { name: new RegExp(E.checks.set_up) });
    act(() => fireEvent.click(cases[0]));
    expect(status()).toContain(plain(S.behind_less).split("{{m}}")[0]);
    expect(status()).toContain("65.0");
  });

  it("shows only the throw in the preview", async () => {
    renderWithProviders(<DiscusthrowPreview paused />);
    await scene();
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.queryByRole("slider")).toBeNull();
  });
});

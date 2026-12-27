/**
 * The page about falling from the tenth floor against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; the tenth floor and Haldane's shaft; every sentence of the
 * status line; the check cases' "Set it up"; and the preview.
 *
 * Read for a reader who asked for reduced motion, so all four stand on their way.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { MousefallPage, MousefallPreview } from "./mousefall-page";

const X = E.mousefall;
const S = X.play.status;
/** A line of the catalogue with its hard spaces plain, as `plain` makes the page's. */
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
/** By its name, whether its spaces are hard or plain. */
const named = (text: string) => ({ name: (name: string) => plain(name) === plain(text) });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", named(name))));
/** The sliders run on tracks of powers of ten, so the value is typed. */
const type = (label: string, unit: string, value: string) => {
  const field = screen.getByRole("textbox", { name: `${label} (${unit})` });
  act(() => {
    fireEvent.change(field, { target: { value } });
    fireEvent.blur(field);
  });
};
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

describe("falling from the tenth floor", () => {
  it("draws the fall, the speeds and the trick, every equation explained", async () => {
    renderWithProviders(<MousefallPage />);
    const drawn = plain((await scene()).textContent ?? "");
    for (const name of [X.view_chart, X.view_trick]) expect(screen.getByRole("img", named(name))).toBeInTheDocument();
    // Three in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    for (const name of [X.scene.mouse, X.scene.own, X.scene.horse, X.scene.bare]) expect(drawn).toContain(name);
    for (const mass of ["20 g", "4 kg", "500 kg", "30 m"]) expect(drawn).toContain(mass);
    expect(drawn).toContain(fill(X.scene.clock, { s: "2.1" }));
    expect(status()).toContain(fill(S.halfway, { v: "77", bare: "87", end: "123", near: "138" }));
  });

  it("lets the cat reach its end speed down the shaft, and hurries the picture there", async () => {
    renderWithProviders(<MousefallPage />);
    await scene();
    press(X.play.shaft);
    expect(status()).toContain(fill(S.limit, { v: "123", end: "123" }));
    // The mouse takes 66 s, shown in at most nine.
    expect(plain((await scene()).textContent ?? "")).toContain(fill(X.scene.clock_fast, { s: "11.6", x: "8" }));
    press(X.play.floors);
    expect(status()).toContain(fill(S.halfway, { v: "77", bare: "87", end: "123", near: "138" }));
  });

  it("says when the air has hardly slowed the animal, and when not even by a km/h", async () => {
    renderWithProviders(<MousefallPage />);
    await scene();
    type(X.play.mass, "kg", "500");
    expect(status()).toContain(fill(S.early, { v: "85", bare: "87", end: "274" }));
    type(X.play.height, "m", "3");
    expect(status()).toContain(fill(S.bare, { v: "28", end: "274" }));
  });

  it("falls more slowly the wider it spreads", async () => {
    renderWithProviders(<MousefallPage />);
    await scene();
    type(X.play.spread, "×", "3");
    expect(status()).toContain("71 km/h");
  });

  it("sets up the check of the skydiver", async () => {
    renderWithProviders(<MousefallPage />);
    await scene();
    const cases = screen.getAllByRole("button", { name: new RegExp(E.checks.set_up) });
    act(() => fireEvent.click(cases[0]));
    expect(plain((await scene()).textContent ?? "")).toContain("348 m");
    expect(status()).toContain("200 km/h");
  });

  it("shows only the fall in the preview", async () => {
    renderWithProviders(<MousefallPreview paused />);
    expect(plain((await scene()).textContent ?? "")).toContain("100 m");
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.queryByRole("slider")).toBeNull();
  });
});

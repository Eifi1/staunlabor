/**
 * The island's page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the
 * drawings, every equation explained; the empty start; the check cases' "Set it up"; an island halved and made ten
 * times as large; one too small and too far for any kind; other dice; and the preview.
 *
 * Read for a reader who asked for reduced motion, for whom the years wait for the Start button.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { IslandsPage, IslandsPreview } from "./islands-page";
import { begin, live } from "./simulate/islands";

const X = E.islands;
const S = X.play.status;
const START = { area_km2: 10, distance_km: 50 };
const SEED = 1963;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent)
    .join(" ");
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const map = () => screen.findByRole("img", { name: X.view_map });
const setUp = (at: number) =>
  act(() => fireEvent.click(screen.getAllByRole("button", { name: new RegExp(E.checks.set_up) })[at]));
/** How many kinds live on `island` after `years` from the page's first dice. */
const kinds = (island: typeof START, years: number) => String(live(island, begin(SEED), years).living.length);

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

describe("the island and its kinds", () => {
  it("draws the map and the three charts, every equation explained, and starts with nobody there", async () => {
    renderWithProviders(<IslandsPage />);
    await map();
    for (const name of [X.view_curves, X.view_time, X.view_trick])
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Five in the model, one in how it is computed, one in the trick, six check cases.
    expect(legends()).toHaveLength(13);
    expect(status()).toContain(S.start);
  });

  it("sets up a check's island in its year, and says that the number swings about its balance", async () => {
    renderWithProviders(<IslandsPage />);
    await map();
    setUp(0);
    expect(status()).toContain(fill(S.steady, { y: "100", n: kinds(START, 100), b: "24.4" }));
    setUp(2);
    expect(status()).toContain(fill(S.filling, { y: "31", n: kinds(START, 31), b: "24.4" }));
  });

  it("lets a halved island lose kinds and a larger one gain them, its number unchanged at first", async () => {
    renderWithProviders(<IslandsPage />);
    await map();
    setUp(0);
    const n = kinds(START, 100);
    press(X.play.half);
    expect(sliderText(X.play.area)).toMatch(/^5(\.0)?\b/);
    expect(status()).toContain(fill(S.losing, { y: "100", n, b: "18.6" }));
    press(X.play.ten);
    expect(status()).toContain(fill(S.filling, { y: "100", n, b: "41.9" }));
  });

  it("stops the area's buttons at the sliders' ends", async () => {
    renderWithProviders(<IslandsPage />);
    await map();
    for (let k = 0; k < 3; k++) press(X.play.ten);
    expect(screen.getByRole("button", { name: X.play.ten })).toBeDisabled();
    expect(screen.getByRole("button", { name: X.play.half })).toBeEnabled();
  });

  it("says that an island moved far out loses its kinds, and to how few", async () => {
    renderWithProviders(<IslandsPage />);
    await map();
    setUp(0);
    // The kinds that came while it lay nearer are on their way out.
    setSlider(X.play.distance, 300);
    expect(status()).toContain(fill(S.losing, { y: "100", n: kinds(START, 100), b: "0.22" }));
  });

  it("begins another story with other dice", async () => {
    renderWithProviders(<IslandsPage />);
    await map();
    setUp(0);
    press(X.play.again);
    expect(status()).toContain(S.start);
  });

  it("shows only the map in the preview, the island settled already", async () => {
    renderWithProviders(<IslandsPreview paused />);
    await map();
    expect(screen.getByText(fill(X.map.year, { y: "80" }))).toBeInTheDocument();
    expect(screen.getByText(fill(X.map.kinds, { n: kinds(START, 80) }))).toBeInTheDocument();
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.queryByRole("slider")).toBeNull();
  });
});

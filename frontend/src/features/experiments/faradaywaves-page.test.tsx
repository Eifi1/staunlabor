/**
 * Faraday's waves, the page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the drawings, every
 * equation explained; each line of the status with a setting that gives it, before and while the ripples grow, stand, fade and stay away; the
 * thicker oil's stripes; a check case by "Set it up"; the preview.
 *
 * The page is read for a reader who asked for reduced motion, for whom it starts at rest: the button that skips twenty shakes moves it, so no
 * frame has to be waited for.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { FaradaywavesPage, FaradaywavesPreview } from "./faradaywaves-page";

const X = E.faradaywaves;
const P = X.play;
/** Hard spaces as plain ones, on both sides. */
const plain = (text: string) => text.replace(/\u00a0/g, " ");
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const scene = () => screen.findByRole("img", { name: X.views.scene });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const skip = (times = 1) => {
  for (let i = 0; i < times; i++) press(fill(P.skip, { shakes: "20" }));
};
/** Sets the shaking by its number field: its track is logarithmic. */
const shake = (g: string) => {
  const field = screen.getByRole("textbox", { name: `${P.shake} (g)` });
  act(() => {
    fireEvent.change(field, { target: { value: g } });
    fireEvent.blur(field);
  });
};
/** Whether the page's own line says so: the kit's tiles have status regions of their own. */
const says = (line: string, values: Record<string, string> = {}) =>
  expect(screen.getAllByRole("status").map((region) => plain(region.textContent))).toContain(plain(fill(line, values)));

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

describe("Faraday's waves", () => {
  it("draws the dish, the swings, the threshold and the trick, every equation explained", async () => {
    renderWithProviders(<FaradaywavesPage />);
    await scene();
    for (const name of [X.views.traces, X.views.limit, X.views.trick]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // Three in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    says(P.status.ready);
  });

  it("grows ripples that swing once in two shakes, until the page stops them, and lets them fade below the threshold", async () => {
    renderWithProviders(<FaradaywavesPage />);
    await scene();
    skip();
    says(P.status.growing, { shakes: "20", swings: "10", double: "12.1" });
    skip(2);
    says(P.status.full, { shakes: "60", swings: "30" });
    shake("0.05");
    says(P.status.fading, { shakes: "60", swings: "30", limit: "0.132" });
    skip(15);
    says(P.status.flat, { shakes: "360", limit: "0.132" });
    press(P.just);
    skip();
    expect(screen.getAllByRole("status").some((region) => /doubling every/.test(region.textContent))).toBe(true);
  });

  it("leaves the thin oil smooth at the water's shaking, and shows what was measured in it", async () => {
    renderWithProviders(<FaradaywavesPage />);
    await scene();
    expect(document.body.textContent).not.toContain(P.limit_measured);
    pick(P.liquids.thin);
    says(P.status.ready);
    skip();
    says(P.status.flat, { shakes: "20", limit: "1.37" });
    expect(document.body.textContent).toContain(P.limit_measured);
  });

  it("names the pattern seen in the thicker oil at each beat", async () => {
    renderWithProviders(<FaradaywavesPage />);
    await scene();
    const shows = (line: string) => expect(document.body.textContent).toContain(line);
    shows(P.patterns.water_squares);
    pick(P.liquids.thick);
    shows(P.patterns.thick_stripes);
    setSlider(P.hz, 40);
    shows(P.patterns.thick_squares);
    setSlider(P.hz, 20);
    shows(P.patterns.thick_hexagons);
  });

  it("sets up Rayleigh's bar", async () => {
    renderWithProviders(<FaradaywavesPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    says(P.status.ready);
    expect(document.body.textContent).toContain("15.5");
    expect(plain(document.body.textContent)).toContain(plain(fill(P.caption, { pace: "2", hz: "31" })));
  });

  it("previews the ripples, no controls", async () => {
    renderWithProviders(<FaradaywavesPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

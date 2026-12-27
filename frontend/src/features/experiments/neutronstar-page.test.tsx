/**
 * The page of the squeezed star against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the
 * drawings, every equation explained; the sun's seven grams; the sun squeezed to a town; the stars to choose; a ball that
 * nothing holds; the check cases' "Set it up"; the preview.
 *
 * Read for a reader who asked for reduced motion, for whom the star is squeezed at once, so no frame has to be waited for.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { NeutronstarPage, NeutronstarPreview } from "./neutronstar-page";

const X = E.neutronstar;
const P = X.play;
/** Found as the library reads a text: its hard spaces as plain ones. */
const plain = (text: string) => text.replace(/\u00a0/g, " ");
const fill = (line: string, values: Record<string, string>) =>
  plain(Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line));
const scene = () => screen.findByRole("img", { name: X.view_spoon });
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const thin = (spoon: string) => fill(P.status.thin, { spoon });
const dense = (spoon: string, cube: string, times: string) => fill(P.status.dense, { spoon, cube, times });
const spoonful = (value: string) => fill(X.scene.weighs, { value });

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

describe("a teaspoon like a mountain", () => {
  it("opens with the sun and its seven grams, both drawings and every equation explained", async () => {
    renderWithProviders(<NeutronstarPage />);
    const view = within(await scene());
    expect(view.getByText(spoonful("7.05 g"))).toBeInTheDocument();
    expect(view.getByText(X.scene.earth)).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_chart })).toBeInTheDocument();
    // Three in the model, one in how it is computed, one in the trick, six check cases.
    expect(legends()).toHaveLength(11);
    expect(screen.getByText(thin("7.05 g"))).toBeInTheDocument();
  });

  it("squeezes the sun to the size of a town", async () => {
    renderWithProviders(<NeutronstarPage />);
    const view = within(await scene());
    act(() => fireEvent.click(screen.getByRole("button", { name: PLAY.start })));
    expect(await screen.findByText(dense("1.23 billion t", "769 m", "1.0"))).toBeInTheDocument();
    expect(view.getByText(plain(X.scene.tower))).toBeInTheDocument();
    expect(view.getByText(X.scene.everest)).toBeInTheDocument();
  });

  it("compares a white dwarf and two neutron stars", async () => {
    renderWithProviders(<NeutronstarPage />);
    await scene();
    pick(P.star_names.sirius);
    expect(await screen.findByText(thin("13.5 t"))).toBeInTheDocument();
    pick(P.star_names.typical);
    expect(await screen.findByText(dense("1.72 billion t", "861 m", "1.4"))).toBeInTheDocument();
    pick(P.star_names.heavy);
    expect(await screen.findByText(dense("2.62 billion t", "990 m", "2.1"))).toBeInTheDocument();
  });

  it("says that nothing holds a ball that is too small", async () => {
    renderWithProviders(<NeutronstarPage />);
    const view = within(await scene());
    pick(P.star_names.heavy);
    setSlider(P.radius, "0");
    expect(await screen.findByText(fill(P.status.falls, { limit: "6.9" }))).toBeInTheDocument();
    expect(view.getByText(X.scene.falls)).toBeInTheDocument();
  });

  it("sets up the neutron star of 12 km", async () => {
    renderWithProviders(<NeutronstarPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    expect(await screen.findByText(dense("1.85 billion t", "882 m", "1.5"))).toBeInTheDocument();
    await waitFor(() => expect(sliderText(P.mass)).toMatch(/^1\.35\b/));
  });

  it("previews the squeezed star, no controls", async () => {
    renderWithProviders(<NeutronstarPreview paused />);
    expect(within(await scene()).getByText(spoonful("1.23 billion t"))).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

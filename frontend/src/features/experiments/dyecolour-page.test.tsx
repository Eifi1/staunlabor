/**
 * The page of why carrots are orange against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the drawings, every equation explained; the
 * carotenes to choose; the chain that grows; the dye's amount; the check cases' "Set it
 * up"; the preview.
 *
 * Read for a reader who asked for reduced motion, so the chain stands until Start is
 * pressed.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { DyecolourPage, DyecolourPreview } from "./dyecolour-page";

const X = E.dyecolour;
type Light = "seen" | "unseen";
type Colour = "clear" | "yellow" | "orange" | "red";
const said = (light: Light, nm: string, colour: Colour) =>
  `${X.play.status[light].replace("{{nm}}", nm)} ${X.play.status[colour]}`;
const status = () => screen.getAllByRole("status").find((element) => element.textContent?.includes("nm"))?.textContent;
const sceneView = () => screen.findByRole("img", { name: X.view_scene });
/** The double bonds drawn: one stroke each. */
const doubles = (view: HTMLElement) =>
  view.querySelector('[data-testid="double-bonds"]')?.getAttribute("d")?.match(/M/g)?.length;
const START = said("unseen", "284", "clear");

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

describe("why carrots are orange", () => {
  it("draws the chain, the box and both charts, every equation explained, clear at first", async () => {
    renderWithProviders(<DyecolourPage />);
    const view = await sceneView();
    for (const name of [X.view_box, X.view_chains, X.view_cyanines]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // Three in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    expect(status()).toBe(START);
    expect(doubles(view)).toBe(3);
    expect(view).toHaveTextContent("284 nm");
    expect(screen.getByRole("radio", { name: X.play.substances.phytoene })).toBeChecked();
  });

  it("turns orange with the carrot's dye, two of its double bonds in rings", async () => {
    renderWithProviders(<DyecolourPage />);
    const view = await sceneView();
    act(() => fireEvent.click(screen.getByRole("radio", { name: X.play.substances.beta })));
    await waitFor(() => expect(status()).toBe(said("seen", "452", "orange")));
    expect(doubles(view)).toBe(11);
    expect(sliderText(X.play.bonds)).toMatch(/^11\b/);
    setSlider(X.play.amount, "0.05");
    await waitFor(() => expect(status()).toBe(said("seen", "452", "yellow")));
  });

  it("goes by yellow to red as the chain gets longer, no substance chosen", async () => {
    renderWithProviders(<DyecolourPage />);
    await sceneView();
    setSlider(X.play.bonds, "8");
    await waitFor(() => expect(status()).toBe(said("seen", "424", "yellow")));
    setSlider(X.play.bonds, "15");
    await waitFor(() => expect(status()).toBe(said("seen", "503", "red")));
    expect(screen.queryByRole("radio", { name: X.play.substances.beta })).not.toBeChecked();
  });

  it("lets the chain grow, and starts short again", { timeout: 180_000 }, async () => {
    renderWithProviders(<DyecolourPage />);
    await sceneView();
    act(() => fireEvent.click(screen.getByRole("button", { name: "Start" })));
    await waitFor(() => expect(status()).not.toBe(START), { timeout: 60_000 });
    act(() => fireEvent.click(screen.getByRole("button", { name: "Start again" })));
    await waitFor(() => expect(sliderText(X.play.bonds)).toMatch(/^3\b/), { timeout: 60_000 });
  });

  it("sets up the check cases: lutein, and the chain worked by hand", async () => {
    renderWithProviders(<DyecolourPage />);
    await sceneView();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[2]));
    await waitFor(() => expect(status()).toBe(said("seen", "446", "yellow")));
    act(() => fireEvent.click(buttons[3]));
    await waitFor(() => expect(status()).toBe(said("seen", "405", "yellow")));
  });

  it("previews the chain, no controls", async () => {
    renderWithProviders(<DyecolourPreview paused />);
    expect(doubles(await sceneView())).toBe(3);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

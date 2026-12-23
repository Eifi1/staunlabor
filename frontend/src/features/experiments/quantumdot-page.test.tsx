/**
 * The page of the colour that comes from the size against a mocked engine whose answer
 * is the real engine's (`src/test/experiments.ts`): the drawings, every equation
 * explained; the vials; the box that overshoots and nearly hits; the grain that grows;
 * the check cases' "Set it up"; the preview.
 *
 * Read for a reader who asked for reduced motion, so the grain stands until Run is
 * pressed.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { QuantumdotPage, QuantumdotPreview } from "./quantumdot-page";

const X = E.quantumdot;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const said = (colour: keyof typeof X.play.status, box: "near" | "over", v: [string, string, string, string]) =>
  `${fill(X.play.status[colour], { size: v[0], nm: v[1] })} ${fill(X.play.status[box], { box: v[2], quantum: v[3] })}`;
const status = () => screen.getAllByRole("status").find((element) => element.textContent?.includes("eV"))?.textContent;
const sceneView = () => screen.findByRole("img", { name: X.view_scene });
/** The atoms drawn: circles in the two paths of the grain. */
const atomsIn = (view: HTMLElement) =>
  [...view.querySelectorAll("path")].reduce((n, path) => n + (path.getAttribute("d")?.match(/0 1 0/g)?.length ?? 0), 0);
const BLUE = said("blue", "over", ["2.20", "483", "4.60", "2.57"]);
const RED = said("red", "near", ["6.95", "640", "1.98", "1.94"]);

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

describe("the colour from the size", () => {
  it("draws the vials, the box and the sizes, every equation explained, blue at first", async () => {
    renderWithProviders(<QuantumdotPage />);
    const view = await sceneView();
    for (const name of [X.view_box, X.view_sizes]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Three in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    expect(status()).toBe(BLUE);
    expect(view).toHaveTextContent("483 nm");
    expect(view).toHaveTextContent(fill(X.scene.wide, { size: "2.20" }));
    expect(screen.getByRole("radio", { name: "2.20" })).toBeChecked();
    // The large vial's liquid and the maker's six: on a screen the last two are the same red, as the caption says.
    const liquids = [...view.querySelectorAll('path[fill-opacity="0.92"]')].map((path) => path.getAttribute("fill"));
    expect(liquids).toHaveLength(7);
    expect(new Set(liquids.slice(1)).size).toBe(5);
    expect(liquids[5]).toBe(liquids[6]);
    expect(screen.getByText(fill(X.play.box_note, { nm: "270" }))).toBeInTheDocument();
  });

  it("turns red with the vial of the largest grains, where the box nearly hits", async () => {
    renderWithProviders(<QuantumdotPage />);
    const view = await sceneView();
    const few = atomsIn(view);
    act(() => fireEvent.click(screen.getByRole("radio", { name: "6.95" })));
    await waitFor(() => expect(status()).toBe(RED));
    expect(atomsIn(view)).toBeGreaterThan(5 * few);
    expect(sliderText(X.play.size)).toMatch(/^6\.95\b/);
  });

  it("goes through green, yellow and orange in between, no vial chosen", async () => {
    renderWithProviders(<QuantumdotPage />);
    await sceneView();
    for (const [size, words] of [
      ["2.5", X.play.status.green],
      ["3.5", X.play.status.yellow],
      ["4", X.play.status.orange],
    ]) {
      setSlider(X.play.size, size);
      await waitFor(() => expect(status()).toContain(fill(words, { size: Number(size).toFixed(2) }).split("{{")[0]));
    }
    expect(screen.queryByRole("radio", { checked: true })).not.toBeInTheDocument();
  });

  it("lets the grain grow, and starts small again", async () => {
    renderWithProviders(<QuantumdotPage />);
    await sceneView();
    act(() => fireEvent.click(screen.getByRole("button", { name: "Run" })));
    await waitFor(() => expect(status()).not.toBe(BLUE));
    act(() => fireEvent.click(screen.getByRole("button", { name: "Start again" })));
    await waitFor(() => expect(sliderText(X.play.size)).toMatch(/^2\.[0-2]/));
  });

  it("sets up the check cases: the red vial, the grain of five nanometres", async () => {
    renderWithProviders(<QuantumdotPage />);
    await sceneView();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    await waitFor(() => expect(status()).toBe(RED));
    act(() => fireEvent.click(buttons[4]));
    await waitFor(() => expect(status()).toBe(said("orange", "over", ["5.00", "609", "2.24", "2.04"])));
  });

  it("previews the grain, no controls", async () => {
    renderWithProviders(<QuantumdotPreview paused />);
    expect(atomsIn(await sceneView())).toBeGreaterThan(20);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

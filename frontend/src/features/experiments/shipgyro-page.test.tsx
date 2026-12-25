/**
 * The yacht's gyro's page against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; the start with the wheel held; the
 * wheel let go; flat water, a wheel that stands still, a loose brake that makes it worse and waves too high
 * to hold; a check case's "Set it up"; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { ShipgyroPage, ShipgyroPreview } from "./shipgyro-page";
import { useTried } from "./tried";

const G = E.shipgyro;
const S = G.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const status = () => screen.getAllByRole("status").map((element) => element.textContent);
const says = (...lines: string[]) => waitFor(() => expect(status()).toContain(lines.join(" ")));
const scene = () => screen.findByRole("img", { name: G.view_scene });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
  // Nothing moves by itself: what is read here does not wait for a frame.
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

describe("the wheel that keeps a yacht from rolling", () => {
  it("starts with the wheel held and the yacht rolling, every equation explained", async () => {
    renderWithProviders(<ShipgyroPage />);
    expect(await scene()).toBeInTheDocument();
    for (const name of [G.view_trace, G.view_trick]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // Two in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(10);
    await says(fill(S.locked, { deg: "15.6" }));
    expect(screen.getByText(G.scene.locked)).toBeInTheDocument();
  });

  it("calms the yacht once the wheel may tip, and holds it again", async () => {
    renderWithProviders(<ShipgyroPage />);
    await scene();
    press(G.play.let_go);
    await says(fill(S.helps, { deg: "2.1", before: "15.6" }), fill(S.tips, { deg: "28.3" }));
    expect(screen.getByText(G.scene.free)).toBeInTheDocument();
    press(G.play.lock);
    await says(fill(S.locked, { deg: "15.6" }));
  });

  it("says so where there is no wave, no spin or no angle that would hold the yacht", async () => {
    renderWithProviders(<ShipgyroPage />);
    await scene();
    expect(screen.queryByText(G.play.needed_none)).not.toBeInTheDocument();
    setSlider(G.play.height, "40");
    expect(await screen.findByText(G.play.needed_none)).toBeInTheDocument();
    setSlider(G.play.height, "20");
    setSlider(G.play.spin, "0");
    await says(fill(S.still, { deg: "15.6" }));
    setSlider(G.play.height, "0");
    await says(S.flat);
  });

  it("makes it worse with a loose brake in longer waves, the wheel at its stops", async () => {
    renderWithProviders(<ShipgyroPage />);
    await scene();
    setSlider(G.play.height, "30");
    setSlider(G.play.period, "5");
    setSlider(G.play.brake, "100");
    press(G.play.let_go);
    await says(fill(S.worse, { deg: "7.4", before: "3.3" }), S.stops);
  });

  it("sets up a check case, its waves and its wheel", async () => {
    renderWithProviders(<ShipgyroPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    await waitFor(() => expect(sliderText(G.play.period)).toMatch(/^5\.00/));
    expect(sliderText(G.play.height)).toMatch(/^1/);
    expect(screen.getByRole("button", { name: G.play.lock })).toBeInTheDocument();
  });

  it("previews the yacht with its wheel still held, no controls", async () => {
    renderWithProviders(<ShipgyroPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.getByText(G.scene.locked)).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

/**
 * The warm rock's page against the engine's defaults (`src/test/experiments.ts`): the scene and both charts, every equation
 * explained; the valleys filled in; the thermometer under the valley, on the slope and out in the open; the check cases' "Set it
 * up"; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { formatNumber } from "@/shared/lib/format";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { WarmrockPage, WarmrockPreview } from "./warmrock-page";

const W = E.warmrock;
const S = W.play.status;
const plain = (text: string | null | undefined) => (text ?? "").replaceAll("\u00a0", " ");
const fill = (line: string, values: Record<string, string>) =>
  plain(Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line));
/** The line on the rock: the kit's tiles have empty status regions of their own, so it is found by its words. */
const says = (...parts: string[]) =>
  waitFor(() =>
    expect(screen.getAllByRole("status").map((e) => plain(e.textContent))).toContain(parts.map(plain).join(" ")),
  );
const here = (cover: number, rock: string, rule: string) =>
  fill(S.here, { cover: formatNumber(cover, 0, "en"), rock, rule });
const scene = () => screen.findByRole("img", { name: W.view_scene });

beforeEach(() => {
  mockExperiments();
  // Whoever wants no motion: what is read here does not wait for a frame.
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

describe("the warm rock", () => {
  it("draws the mountain and both charts, every equation explained, 37 degrees beneath the summit", async () => {
    renderWithProviders(<WarmrockPage />);
    await scene();
    expect(screen.getByRole("img", { name: W.view_tunnel })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: W.view_depth })).toBeInTheDocument();
    // Four in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    await says(here(2450, "37.3", "69.0"), fill(S.cooler, { flat: "44.5" }));
  });

  it("gets warmer beneath the summit once the valleys are filled in", async () => {
    renderWithProviders(<WarmrockPage />);
    await scene();
    const button = screen.getByRole("button", { name: W.play.fill });
    act(() => fireEvent.click(button));
    await says(here(2450, "44.5", "69.0"), S.same);
    expect(button).toBeDisabled();
  });

  it("is kept warm beneath the valley, and as warm as flat land on the slope", async () => {
    renderWithProviders(<WarmrockPage />);
    await scene();
    setSlider(W.play.place, "0");
    await says(here(850, "24.8", "31.4"), fill(S.warmer, { flat: "22.9" }));
    setSlider(W.play.place, "5");
    await says(here(1453, "31.0", "45.6"), S.same);
  });

  it("says where the tunnel lies out in the open", async () => {
    renderWithProviders(<WarmrockPage />);
    await scene();
    setSlider(W.play.place, "0");
    setSlider(W.play.depth, "1000");
    await says(fill(S.open, { air: "2.0" }));
    expect(screen.getByText(W.scene.open)).toBeInTheDocument();
    expect(screen.getByText(W.play.air_tile)).toBeInTheDocument();
    expect(screen.queryByText(W.play.rock_tile)).not.toBeInTheDocument();
  });

  it("sets up a case", async () => {
    renderWithProviders(<WarmrockPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[5]));
    await says(here(850, "24.8", "31.4"), fill(S.warmer, { flat: "22.9" }));
  });

  it("previews the mountain with its thermometer, no controls", async () => {
    renderWithProviders(<WarmrockPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.getByTestId("thermometer")).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

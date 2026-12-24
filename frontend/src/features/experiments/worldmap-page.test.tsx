/**
 * The world map's page against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; Greenland 16.6 times too large at
 * home and nearly right on the equator; the map that keeps the area and pulls the shape; the piece held on
 * the map; the flight; the check cases' "Set it up"; the preview.
 *
 * Read for a reader who asked for reduced motion, for whom a piece lies at its new place at once.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { WorldmapPage, WorldmapPreview } from "./worldmap-page";

const X = E.worldmap;
const S = X.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent)
    .join(" ");
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const map = () => screen.findByRole("img", { name: X.view_map });
const piece = X.play.pieces.greenland;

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

describe("Greenland is not that big", () => {
  it("draws the map and the trick, every equation explained, Greenland 16.6 times too large", async () => {
    renderWithProviders(<WorldmapPage />);
    await map();
    expect(screen.getByRole("img", { name: X.view_trick })).toBeInTheDocument();
    // Five in the mathematical background, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(13);
    expect(status()).toContain(fill(S.size, { piece, times: "16.6" }));
    expect(status()).toContain(S.shape_true);
    expect(status()).toContain(fill(S.fits, { here: "0.9", real: "13.9" }));
    expect(screen.getByRole("button", { name: X.play.home })).toBeDisabled();
  });

  it("lays Greenland on the equator, where it is nearly right, and home again", async () => {
    renderWithProviders(<WorldmapPage />);
    await map();
    press(X.play.equator);
    await waitFor(() => expect(status()).toContain(fill(S.size, { piece, times: "1.01" })));
    expect(status()).toContain(fill(S.fits, { here: "15.3", real: "13.9" }));
    expect(screen.getByRole("button", { name: X.play.equator })).toBeDisabled();
    press(X.play.home);
    await waitFor(() => expect(status()).toContain(fill(S.size, { piece, times: "16.6" })));
  });

  it("keeps the area on the Equal Earth map and pulls the shape", async () => {
    renderWithProviders(<WorldmapPage />);
    await map();
    pick(X.play.maps.equal_earth);
    expect(status()).toContain(fill(S.size_true, { piece }));
    expect(status()).toContain(fill(S.shape, { times: "3.82" }));
    expect(status()).toContain(fill(S.fits, { here: "13.9", real: "13.9" }));
  });

  it("moves another piece by its sliders, and says of Africa only what the map does to it", async () => {
    renderWithProviders(<WorldmapPage />);
    await map();
    pick(X.play.pieces.africa);
    pick(X.play.maps.winkel);
    expect(status()).toContain(fill(S.size, { piece: X.play.pieces.africa, times: "0.85" }));
    expect(status()).not.toContain(fill(S.fits, { here: "1.0", real: "1.0" }));
    // At 58° north a part of Africa would leave the map's side long before 150° east.
    setSlider(X.play.lat, "58");
    setSlider(X.play.lon, "150");
    await waitFor(() => expect(sliderText(X.play.lon)).toMatch(/^91/));
  });

  it("shows the circles, and the flight with both its lengths", async () => {
    renderWithProviders(<WorldmapPage />);
    await map();
    pick(X.play.shows.circles);
    expect(screen.getByText(X.play.captions.circles)).toBeInTheDocument();
    pick(X.play.shows.flight);
    expect(screen.getByText(X.play.captions.flight)).toBeInTheDocument();
    expect(status()).toContain(fill(S.flight, { great: "9,534", rhumb: "10,746" }));
    expect(screen.getByText(X.scene.los_angeles)).toBeInTheDocument();
  });

  it("sets up the check cases, each with its map", async () => {
    renderWithProviders(<WorldmapPage />);
    await map();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    await waitFor(() => expect(sliderText(X.play.lat)).toMatch(/^35/));
    act(() => fireEvent.click(buttons[3]));
    await waitFor(() => expect(screen.getByRole("radio", { name: X.play.maps.equal_earth })).toBeChecked());
    expect(status()).toContain(fill(S.shape, { times: "1.35" }));
    act(() => fireEvent.click(buttons[4]));
    await waitFor(() => expect(screen.getByRole("radio", { name: X.play.shows.flight })).toBeChecked());
  });

  it("previews the map, no controls", async () => {
    renderWithProviders(<WorldmapPreview paused />);
    await map();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

/**
 * The page on the circles round the pole star against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; the pole as high as the latitude, flat circles at the
 * pole, straight ones on the equator, the other pole in the south; the marked star in the picture, behind the camera and
 * under the horizon; the shutter's time by its slider; the check cases' "Set it up"; the preview.
 *
 * Read for a reader who asked for reduced motion, so the sky stands still until it is started.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { StartrailsPage, StartrailsPreview } from "./startrails-page";

const X = E.startrails;
const P = X.play;
const S = P.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const scene = () => screen.findByRole("img", { name: X.view_sky });
/** The status line: how the sky turns, then what the marked star does. */
const says = (sky: string, star: string) => screen.findByText(`${sky} ${star}`);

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

describe("the circles round the pole star", () => {
  it("draws the sky from inside and outside, every equation explained, the pole as high as the latitude", async () => {
    renderWithProviders(<StartrailsPage />);
    await scene();
    expect(screen.getByRole("img", { name: X.view_dome })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_latitude })).toBeInTheDocument();
    // Five in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    expect(await says(fill(S.north, { pole: "47.0" }), fill(S.crosses, { hours: "19.9" }))).toBeInTheDocument();
    expect(screen.getByText(fill(X.drawing.open, { hours: "3.0" }))).toBeInTheDocument();
    expect(screen.getByText(fill(X.drawing.turned, { deg: "45" }))).toBeInTheDocument();
    expect(screen.getByText(fill(P.now.ahead, { deg: "56.6" }))).toBeInTheDocument();
  });

  it("runs the circles flat at the pole and straight up on the equator, looking east there", async () => {
    renderWithProviders(<StartrailsPage />);
    await scene();
    pick(P.places.pole);
    expect(await says(S.pole, S.always)).toBeInTheDocument();
    pick(P.places.equator);
    expect(await says(S.equator, fill(S.crosses, { hours: "12.0" }))).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: P.looks.east })).toBeChecked();
  });

  it("turns to the southern pole in the south, with the marked star behind the camera or never up", async () => {
    renderWithProviders(<StartrailsPage />);
    await scene();
    pick(P.places.south);
    expect(await says(fill(S.south, { pole: "34.0" }), fill(S.crosses, { hours: "7.6" }))).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: P.looks.south })).toBeChecked();
    setSlider(P.latitude, "-60");
    expect(await says(fill(S.south, { pole: "60.0" }), S.never)).toBeInTheDocument();
    expect(screen.getByText(P.now.below)).toBeInTheDocument();
  });

  it("says when the marked star stands behind the camera", async () => {
    renderWithProviders(<StartrailsPage />);
    await scene();
    pick(P.looks.south);
    expect(await screen.findByText(fill(P.now.behind, { deg: "56.6" }))).toBeInTheDocument();
  });

  it("keeps a star on the horizon at the edge, and closes the circles after a whole turn", async () => {
    renderWithProviders(<StartrailsPage />);
    await scene();
    pick(P.places.pole);
    setSlider(P.star, "0");
    expect(await says(S.pole, S.edge)).toBeInTheDocument();
    setSlider(P.open, "24");
    expect(await screen.findByText(fill(X.drawing.turned, { deg: "360" }))).toBeInTheDocument();
    expect(sliderText(P.open)).toMatch(/^23\.93/);
  });

  it("sets a check case up: Vega never sets at 52 degrees north", async () => {
    renderWithProviders(<StartrailsPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    expect(await says(fill(S.north, { pole: "52.0" }), S.always)).toBeInTheDocument();
    expect(sliderText(P.open)).toMatch(/^6\.00/);
  });

  it("previews the trails, no controls", async () => {
    renderWithProviders(<StartrailsPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.getByText(fill(X.drawing.open, { hours: "5.0" }))).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

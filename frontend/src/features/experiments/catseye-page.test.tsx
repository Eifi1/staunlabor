/**
 * The corner reflector's page against a mocked engine whose answer is the
 * real engine's (`src/test/experiments.ts`): the corner, the opening, the spots
 * and the trick's chart, every equation explained; the page's mirrors 20° off,
 * 45.6 % back straight into the headlamp; the bike prism head-on and its angle
 * error for the eye, 12.0′; its total reflection failing past 19.0°; the
 * Moon's 2.57 s; a lamp too steep for all three mirrors; the check cases' "Set
 * it up"; and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { CatseyePage, CatseyePreview } from "./catseye-page";
import { useTried } from "./tried";

const C = E.catseye;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
/** The play's line under the controls: the one status that reads as one of the page's. */
const shapes = Object.values<string>(C.play.status).map(
  (line) => new RegExp(`^${line.replace(/[.*+?^$()|[\]\\]/g, "\\$&").replace(/\{\{\w+\}\}/g, ".*")}$`),
);
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent ?? "")
    .find((text) => shapes.some((shape) => shape.test(text)));
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const scene = () => screen.findByRole("img", { name: C.view_scene });

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

describe("the corner reflector", () => {
  it("draws the corner, the opening, the spots and the chart, every equation explained, 45.6 % back", async () => {
    renderWithProviders(<CatseyePage />);
    await scene();
    expect(screen.getByRole("img", { name: C.view_aperture })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: C.view_spots })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: C.view_trick })).toBeInTheDocument();
    // Seven in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(14);
    expect(status()).toBe(fill(C.play.status.exact, { share: "45.6", airy: "0.22 mm", eye: "0.85 m" }));
    expect(sliderText(C.play.tilt)).toMatch(/^20\b/);
    expect(screen.getByText(C.model.aperture_numbers)).toBeInTheDocument();
    expect(screen.getByText(C.sweet.numbers)).toBeInTheDocument();
  });

  it("sets the bike prism head-on and gives it the 12.0′ that reach the eye", async () => {
    renderWithProviders(<CatseyePage />);
    await scene();
    pick(C.play.kind_prism);
    press(C.play.head_on);
    await waitFor(() =>
      expect(status()).toBe(fill(C.play.status.exact, { share: "66.7", airy: "2.2 cm", eye: "0.85 m" })),
    );
    press(C.play.for_eye);
    await waitFor(() => expect(sliderText(C.play.error)).toMatch(/^12\.0\b/));
    expect(status()).toBe(fill(C.play.status.reach, { share: "66.7", ring: "0.85 m", eye: "0.85 m", d: "50" }));
  });

  it("lets light out of the prism past 19.0° towards an edge", async () => {
    renderWithProviders(<CatseyePage />);
    await scene();
    pick(C.play.kind_prism);
    setSlider(C.play.tilt, "25");
    await waitFor(() => expect(status()).toBe(fill(C.play.status.leak, { limit: "19.0" })));
  });

  it("sends the Moon's light back in 2.57 s, onto 13.1 km, with no car to set", async () => {
    renderWithProviders(<CatseyePage />);
    await scene();
    pick(C.play.kind_moon);
    press(C.play.head_on);
    await waitFor(() =>
      expect(status()).toBe(fill(C.play.status.moon, { share: "100.0", airy: "13.1 km", t: "2.57" })),
    );
    expect(screen.queryByRole("slider", { name: C.play.distance })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: C.play.for_eye })).toBeDisabled();
  });

  it("gets nothing back once the lamp is too steep for all three mirrors", async () => {
    renderWithProviders(<CatseyePage />);
    await scene();
    setSlider(C.play.tilt, "60");
    await waitFor(() => expect(status()).toBe(C.play.status.dark));
  });

  it("sets up the triangle's two thirds and the trip to the Moon", async () => {
    renderWithProviders(<CatseyePage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    await waitFor(() =>
      expect(status()).toBe(fill(C.play.status.exact, { share: "66.7", airy: "2.2 cm", eye: "0.85 m" })),
    );
    act(() => fireEvent.click(buttons[5]));
    await waitFor(() =>
      expect(status()).toBe(fill(C.play.status.moon, { share: "100.0", airy: "13.1 km", t: "2.57" })),
    );
  });

  it("previews the lamp walking round the corner, no controls", async () => {
    renderWithProviders(<CatseyePreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

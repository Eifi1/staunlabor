/**
 * The falling cabins' page against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the three drawings, every equation explained; the person at rest
 * 400 km up, afloat at the orbit's speed, pushed by the ceiling beyond it; the lift up, even and
 * with its rope cut; the aeroplane's three phases; the check cases' "Set it up"; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { useTried } from "./tried";
import { WeightlessPage, WeightlessPreview } from "./weightless-page";

const W = E.weightless;
const P = W.play;
const S = P.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const status = () => screen.getAllByRole("status").map((element) => element.textContent);
const says = (text: string) => waitFor(() => expect(status()).toContain(text));
const cabin = () => screen.findByRole("img", { name: W.view_cabin });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const reads = (kg: string) => expect(screen.getByText(fill(W.scene.scale, { kg }))).toBeInTheDocument();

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

describe("to float is to fall", () => {
  it("draws the cabin and both charts, every equation explained, a person of 62 kg standing 400 km up", async () => {
    renderWithProviders(<WeightlessPage />);
    expect(await cabin()).toBeInTheDocument();
    for (const name of [W.view_chart, W.view_height]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Five in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    await says(fill(S.station_rail, { height: "400", percent: "88.5", speed: "0.00", bent: "0.0", kg: "62.0" }));
    reads("62.0");
    expect(screen.getByText(W.scene.floor)).toBeInTheDocument();
  });

  it("lets the person float at the orbit's speed, with what little is left beside the middle", async () => {
    renderWithProviders(<WeightlessPage />);
    await cabin();
    expect(screen.queryByText(P.tiles.rest)).not.toBeInTheDocument();
    press(P.orbit);
    await says(fill(S.station_floats, { speed: "7.67", kg: "0.0" }));
    reads("0.0");
    expect(screen.queryByText(W.scene.floor)).not.toBeInTheDocument();
    expect(screen.getByText(P.tiles.rest)).toBeInTheDocument();
  });

  it("has the ceiling push once the cabin is too fast for its height", async () => {
    renderWithProviders(<WeightlessPage />);
    await cabin();
    setSlider(P.speed, "9");
    await says(fill(S.station_ceiling, { height: "400", kg: "23.3" }));
    expect(screen.getByText(W.scene.ceiling)).toBeInTheDocument();
    expect(screen.getByText(P.tiles.ceiling)).toBeInTheDocument();
  });

  it("weighs more in a lift that gathers speed upwards, nothing with the rope cut", async () => {
    renderWithProviders(<WeightlessPage />);
    await cabin();
    pick(P.cabins.lift);
    await says(fill(S.lift_even, { kg: "70.0" }));
    setSlider(P.accel, "-1.2");
    await says(fill(S.lift_up, { accel: "1.20", kg: "78.6", person: "70" }));
    press(P.cut);
    await says(fill(S.lift_floats, { kg: "0.0" }));
  });

  it("flies the aeroplane through its three phases", async () => {
    renderWithProviders(<WeightlessPage />);
    await cabin();
    pick(P.cabins.plane);
    await says(fill(S.plane_pull_up, { kg: "126.0" }));
    setSlider(P.second, "24");
    await says(fill(S.plane_arc, { kg: "0.0", arc: "21" }));
    setSlider(P.second, "40");
    await says(fill(S.plane_pull_out, { kg: "126.0" }));
    expect(screen.queryByRole("button", { name: P.orbit })).not.toBeInTheDocument();
  });

  it("sets up the check cases in their own cabins", async () => {
    renderWithProviders(<WeightlessPage />);
    await cabin();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[2]));
    await says(fill(S.lift_floats, { kg: "0.0" }));
    act(() => fireEvent.click(buttons[3]));
    await says(fill(S.plane_arc, { kg: "0.0", arc: "21" }));
    act(() => fireEvent.click(buttons[4]));
    await waitFor(() => expect(sliderText(P.height)).toMatch(/^418\b/));
    expect(sliderText(P.speed)).toMatch(/^7\.66/);
  });

  it("previews the cabin on its rail, no controls", async () => {
    renderWithProviders(<WeightlessPreview paused />);
    expect(await cabin()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

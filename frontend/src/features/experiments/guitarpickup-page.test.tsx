/**
 * The guitar pickup's page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the
 * string over the pickup, the partials' chart and the trick's, every equation explained; what the four sentences say of
 * steel and nylon, of one coil and two; the place's buttons and its slider; the check cases' "Set it up"; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { GuitarpickupPage, GuitarpickupPreview } from "./guitarpickup-page";

const G = E.guitarpickup;
const P = G.play;
const fill = (text: string, values: Record<string, string>) =>
  Object.entries(values).reduce((out, [key, value]) => out.replaceAll(`{{${key}}}`, value), text);
const scene = () => screen.findByRole("img", { name: G.view_scene });
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const says = (text: string, values: Record<string, string> = {}) =>
  waitFor(() =>
    expect(screen.getAllByRole("status").map((status) => status.textContent)).toContain(fill(text, values)),
  );

// Only the animation frames are faked: the string stands where it was plucked.
beforeEach(() => {
  mockExperiments();
  vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance"] });
});

afterEach(() => {
  vi.useRealTimers();
});

describe("the guitar that hardly sounds", () => {
  it("draws the string, its partials and the trick, every equation explained", async () => {
    renderWithProviders(<GuitarpickupPage />);
    await scene();
    expect(screen.getByRole("img", { name: G.view_partials })).toBeInTheDocument();
    expect(await screen.findByRole("img", { name: G.view_trick })).toBeInTheDocument();
    // Five in the model, one in how it is computed, six check cases.
    await waitFor(() => expect(legends()).toHaveLength(12));
    await says(P.status.steel_hum, { string: "0.69", hum: "0.20", silent: "330" });
    expect(screen.getByRole("switch")).not.toBeChecked();
  });

  it("hears only the hum of a nylon string, and nothing once the second coil is turned round", async () => {
    renderWithProviders(<GuitarpickupPage />);
    await scene();
    pick(P.nylon);
    await says(P.status.nylon_hum, { hum: "0.20" });
    pick(P.coil.alike);
    await says(P.status.nylon_hum, { hum: "0.40" });
    pick(P.coil.turned);
    await says(P.status.nylon_silent);
    pick(P.steel);
    await says(P.status.steel_clean, { string: "1.36", silent: "330" });
  });

  it("is deaf to another tone by the bridge, and no button stands for a place between", async () => {
    renderWithProviders(<GuitarpickupPage />);
    await scene();
    pick(P.places.bridge);
    await says(P.status.steel_hum, { string: "0.43", hum: "0.20", silent: "1,293" });
    setSlider(P.pickup, "100");
    await waitFor(() => expect(sliderText(P.pickup)).toMatch(/^100\.0/));
    for (const name of Object.values<string>(P.places)) expect(screen.getByRole("radio", { name })).not.toBeChecked();
  });

  it("sets up the check cases' pickups", async () => {
    renderWithProviders(<GuitarpickupPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[2]));
    await waitFor(() => expect(screen.getByRole("radio", { name: P.places.bridge })).toBeChecked());
    expect(sliderText(P.width)).toMatch(/^0\.0/);
    act(() => fireEvent.click(buttons[5]));
    await waitFor(() => expect(screen.getByRole("radio", { name: P.coil.turned })).toBeChecked());
    expect(screen.getByRole("radio", { name: P.places.neck })).toBeChecked();
  });

  it("previews the string over its pickup, no controls", async () => {
    renderWithProviders(<GuitarpickupPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

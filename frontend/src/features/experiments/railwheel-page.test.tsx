/**
 * The page of the self-steering wheels against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; the pair in its bend at the start; tighter bends
 * that a flange touches and leads through; the tightest one in balance; a straight track with cones, cylinders and
 * reversed cones; the speed; a check case's "Set it up"; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { RailwheelPage, RailwheelPreview } from "./railwheel-page";
import { useTried } from "./tried";

const X = E.railwheel;
const P = X.play;
const S = P.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const status = () => screen.getAllByRole("status").map((element) => element.textContent);
const says = (line: string) => waitFor(() => expect(status()).toContain(line));
const scene = () => screen.findByRole("img", { name: X.view_scene });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));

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

describe("the wheel that steers itself", () => {
  it("starts in a wide bend, no flange touching, every equation explained", async () => {
    renderWithProviders(<RailwheelPage />);
    expect(await scene()).toBeInTheDocument();
    for (const name of [X.view_chart, X.view_trick]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Five in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(13);
    expect(screen.getByRole("radio", { name: P.tracks.bend })).toBeChecked();
    expect(screen.getByRole("radio", { name: P.shapes.cone })).toBeChecked();
    await says(fill(S.free, { y: "3.45", most: "6.90" }));
  });

  it("touches a flange in a tighter bend and is led by it in a tight one", async () => {
    renderWithProviders(<RailwheelPage />);
    await scene();
    setSlider(P.bend, "1200");
    await says(fill(S.touch, { y: "5.75", x: "25.2" }));
    setSlider(P.bend, "500");
    await says(fill(S.led, { y: "13.80", play: "8.0", x: "23.0" }));
  });

  it("sets the tightest bend the wheels manage in balance", async () => {
    renderWithProviders(<RailwheelPage />);
    await scene();
    press(P.tightest);
    await waitFor(() => expect(sliderText(P.bend)).toMatch(/^870/));
    // Rolling in from the middle it swings past the balance at 7.93 mm and touches all the same.
    await says(fill(S.touch, { y: "7.93", x: "24.2" }));
  });

  it("swings on a straight track with cones, stays off with cylinders, runs to a flange with cones reversed", async () => {
    renderWithProviders(<RailwheelPage />);
    await scene();
    pick(P.tracks.straight);
    await says(fill(S.swing, { off: "5.0", wave: "16.5" }));
    pick(P.shapes.cylinder);
    await says(fill(S.cylinder, { off: "5.0" }));
    expect(screen.getByRole("button", { name: P.tightest })).toBeDisabled();
    setSlider(P.start, "3");
    pick(P.shapes.reversed);
    await says(fill(S.reversed, { x: "4.3" }));
    setSlider(P.start, "0");
    await says(S.poised);
    pick(P.shapes.cone);
    await says(S.centred);
  });

  it("cannot steer round the bend on cylinders", async () => {
    renderWithProviders(<RailwheelPage />);
    await scene();
    pick(P.shapes.cylinder);
    await says(fill(S.cylinder_bend, { x: "25.7" }));
  });

  it("keeps its path at any speed", async () => {
    renderWithProviders(<RailwheelPage />);
    await scene();
    setSlider(P.speed, "300");
    await waitFor(() => expect(sliderText(P.speed)).toMatch(/^300/));
    await says(fill(S.free, { y: "3.45", most: "6.90" }));
  });

  it("sets up a check case, its wheels and its track", async () => {
    renderWithProviders(<RailwheelPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    await says(fill(S.swing, { off: "3.0", wave: "17.2" }));
    expect(screen.getByRole("radio", { name: P.tracks.straight })).toBeChecked();
    act(() => fireEvent.click(buttons[4]));
    await says(fill(S.free, { y: "3.45", most: "6.90" }));
  });

  it("previews the pair rolling, no controls", async () => {
    renderWithProviders(<RailwheelPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

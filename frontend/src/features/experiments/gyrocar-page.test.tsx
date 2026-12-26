/**
 * The page of the car on two wheels against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; the start with the motor; the frame
 * held and free, the wheel drawn back, a load, a wheel that stands still; a check case's "Set it up";
 * and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { GyrocarPage, GyrocarPreview } from "./gyrocar-page";
import { useTried } from "./tried";

const G = E.gyrocar;
const S = G.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
/** The weight over the person's head, as the library reads a text: its hard space as a plain one. */
const load = (kg: string) => fill(G.scene.load, { kg }).replace(/\u00a0/g, " ");
const status = () => screen.getAllByRole("status").map((element) => element.textContent);
const says = (line: string) => waitFor(() => expect(status()).toContain(line));
const scene = () => screen.findByRole("img", { name: G.view_scene });
const choose = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));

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

describe("the car on two wheels", () => {
  it("starts with the motor on the frame, every equation explained", async () => {
    renderWithProviders(<GyrocarPage />);
    expect(await scene()).toBeInTheDocument();
    for (const name of [G.view_trace, G.view_trick]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // Three in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(10);
    await says(S.stands);
    expect(screen.getByText(G.scene.frame_driven)).toBeInTheDocument();
  });

  it("lets the car fall with the frame held, later with it free, and names what does not apply", async () => {
    renderWithProviders(<GyrocarPage />);
    await scene();
    expect(screen.queryByText(G.play.none)).not.toBeInTheDocument();
    choose(G.play.locked);
    await says(fill(S.falls_locked, { s: "1.1" }));
    expect(screen.getAllByText(G.play.none)).toHaveLength(3);
    choose(G.play.free);
    await says(fill(S.falls_free, { s: "28" }));
    setSlider(G.play.spin, "0");
    await says(fill(S.falls_still, { s: "1.1" }));
  });

  it("throws the car over where the motor draws the wheel back, and leaves the wheel tipped where it does neither", async () => {
    renderWithProviders(<GyrocarPage />);
    await scene();
    setSlider(G.play.centre, "-100");
    await says(fill(S.falls_driven, { s: "13" }));
    setSlider(G.play.centre, "0");
    await says(fill(S.tipped, { tip: "1.6" }));
  });

  it("leans away from a load, and sways on where the motor heeds the wheel alone", async () => {
    renderWithProviders(<GyrocarPage />);
    await scene();
    setSlider(G.play.load, "75");
    await says(fill(S.leans, { deg: "1.5", tip: "3.8" }));
    expect(screen.getByText(load("75"))).toBeInTheDocument();
    setSlider(G.play.load, "0");
    setSlider(G.play.push, "0");
    await says(fill(S.sways, { deg: "5.3" }));
  });

  it("sets up a check case, its load and its motor", async () => {
    renderWithProviders(<GyrocarPage />);
    await scene();
    choose(G.play.locked);
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[2]));
    await waitFor(() => expect(sliderText(G.play.load)).toMatch(/^75/));
    expect(screen.getByText(G.scene.frame_driven)).toBeInTheDocument();
  });

  it("previews the car with somebody on the running board, no controls", async () => {
    renderWithProviders(<GyrocarPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.getByText(load("150"))).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

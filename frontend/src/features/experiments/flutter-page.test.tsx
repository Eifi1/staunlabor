/**
 * The bridge that twisted's page against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; the start in the wind of 7 November 1940; a minute
 * run ahead and the page's end at 40°; a light wind, no wind and the limit itself; a stiffer deck; a check case's
 * "Set it up"; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { FlutterPage, FlutterPreview } from "./flutter-page";
import { useTried } from "./tried";

const F = E.flutter;
const S = F.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const status = () => screen.getAllByRole("status").map((element) => element.textContent);
const says = (...lines: string[]) => waitFor(() => expect(status()).toContain(lines.join(" ")));
const scene = () => screen.findByRole("img", { name: F.view_scene });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const seconds = (n: string) => fill(S.seconds, { n });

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

describe("the wind that shook a bridge apart", () => {
  it("starts in the wind of that morning, the twist about to double, every equation explained", async () => {
    renderWithProviders(<FlutterPage />);
    expect(await scene()).toBeInTheDocument();
    for (const name of [F.view_trace, F.view_trick]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // Four in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    await says(fill(S.grows, { time: seconds("37") }), S.beyond);
    expect(screen.getByText(fill(F.scene.twist, { deg: "2.0" }))).toBeInTheDocument();
  });

  it("grows as the time runs ahead and stops at 40 degrees", async () => {
    renderWithProviders(<FlutterPage />);
    await scene();
    press(F.play.ahead);
    expect(await screen.findByText(fill(F.scene.twist, { deg: "6.2" }))).toBeInTheDocument();
    press(F.play.ahead);
    press(F.play.ahead);
    await says(S.full, S.beyond);
    expect(screen.getByText("3:00")).toBeInTheDocument();
  });

  it("dies away in a light wind, down to the half degree, and stands still in its growth at the limit", async () => {
    renderWithProviders(<FlutterPage />);
    await scene();
    setSlider(F.play.wind, "0");
    await says(fill(S.dies, { time: seconds("110") }));
    setSlider(F.play.wind, "16");
    await says(fill(S.brakes, { time: seconds("101") }));
    for (let i = 0; i < 4; i += 1) press(F.play.ahead);
    await says(S.calm);
    press(F.play.to_critical);
    await says(S.steady);
    expect(sliderText(F.play.wind)).toMatch(/^30/);
    press(F.play.to_start);
    await waitFor(() => expect(sliderText(F.play.wind)).toMatch(/^68/));
  });

  it("draws the swirls that are on their way over the deck, and none without wind", async () => {
    renderWithProviders(<FlutterPage />);
    const drawing = await scene();
    const swirls = () => drawing.querySelectorAll('path[d^="M-11,0"]').length;
    // In that morning's wind a swirl crosses in half a swing: of the last ones only the upper one is still there.
    expect(swirls()).toBe(1);
    setSlider(F.play.wind, "8");
    await waitFor(() => expect(swirls()).toBe(4));
    setSlider(F.play.wind, "0");
    await waitFor(() => expect(swirls()).toBe(0));
  });

  it("moves the limit up with a stiffer deck, which six times as stiff stands that wind", async () => {
    renderWithProviders(<FlutterPage />);
    await scene();
    expect(screen.queryByText(F.play.reach_none)).not.toBeInTheDocument();
    setSlider(F.play.stiffness, "6");
    await says(fill(S.dies, { time: fill(S.minutes, { n: "2.0" }) }));
    expect(screen.getByText(F.play.reach_none)).toBeInTheDocument();
  });

  it("sets up a check case, its wind and its deck", async () => {
    renderWithProviders(<FlutterPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[5]));
    await waitFor(() => expect(sliderText(F.play.stiffness)).toMatch(/^4\.0/));
    expect(sliderText(F.play.wind)).toMatch(/^60/);
  });

  it("previews the deck twisting, no controls", async () => {
    renderWithProviders(<FlutterPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

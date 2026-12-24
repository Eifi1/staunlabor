/**
 * The page of the picture that changes with distance against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the three drawings, every equation explained; the walk away
 * that turns the fish into the cat and stops at its end; the reader's own mark; the two faces; a wider
 * picture; one layer alone; the check cases' "Set it up"; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { HybridPage, HybridPreview } from "./hybrid-page";
import { useTried } from "./tried";

const H = E.hybrid;
const P = H.play;
const S = P.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const status = () => screen.getAllByRole("status").map((element) => element.textContent);
const says = (text: string) => waitFor(() => expect(status()).toContain(text));
const scene = () => screen.findByRole("img", { name: H.view_scene });
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));

/** Frames by hand: each call lets `ms` pass in one frame. */
let frames: FrameRequestCallback[] = [];
let now = 0;
const pass = (ms: number) =>
  act(() => {
    now += ms;
    const due = frames;
    frames = [];
    due.forEach((frame) => frame(now));
  });
const passSeconds = (seconds: number) => {
  for (let i = 0; i < seconds * 20; i += 1) pass(50);
};

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
  frames = [];
  now = 0;
  vi.stubGlobal("requestAnimationFrame", (frame: FrameRequestCallback) => frames.push(frame));
  vi.stubGlobal("cancelAnimationFrame", () => {
    frames = [];
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("a fish up close, a cat from afar", () => {
  it("draws the picture, the eye's curve and the recipe, every equation explained, close by at first", async () => {
    renderWithProviders(<HybridPage />);
    expect(await scene()).toBeInTheDocument();
    for (const name of [H.view_eye, H.view_recipe]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Three in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    await says(fill(S.near_fish_cat, { distance: "0.50", swap: "2.11" }));
    expect(screen.queryByText(P.tiles.mine)).not.toBeInTheDocument();
  });

  it("walks away until the cat has won, and stops at the far end", async () => {
    renderWithProviders(<HybridPage />);
    await scene();
    // Restart also starts, from close by, whatever the kit calls Run just then.
    press("Start again");
    passSeconds(2);
    // Two seconds out of twelve bring it to less than a metre: still the fish.
    expect(status().join()).toContain("the fish wins in the model");
    // However many frames the walk loses at its start, after twenty seconds it has ended.
    passSeconds(20);
    await says(fill(S.far_fish_cat, { distance: "20.00", swap: "2.11" }));
  }, 180_000);

  it("marks where it flips for the reader, until the picture is another", async () => {
    renderWithProviders(<HybridPage />);
    await scene();
    press(P.mine);
    expect(screen.getByText(P.tiles.mine)).toBeInTheDocument();
    pick(P.pairs.scowl_laugh);
    await says(fill(S.near_scowl_laugh, { distance: "0.50", swap: "1.92" }));
    expect(screen.queryByText(P.tiles.mine)).not.toBeInTheDocument();
  });

  it("flips twice as far out when it is twice as wide", async () => {
    renderWithProviders(<HybridPage />);
    await scene();
    setSlider(P.width, "16");
    await says(fill(S.near_fish_cat, { distance: "0.50", swap: "4.21" }));
  });

  it("shows one layer alone and says which", async () => {
    renderWithProviders(<HybridPage />);
    await scene();
    pick(P.shows.far);
    await says(S.only_far);
    pick(P.shows.near);
    await says(S.only_near);
  });

  it("sets up the check cases", async () => {
    renderWithProviders(<HybridPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    await says(fill(S.far_fish_cat, { distance: "4.58", swap: "2.11" }));
    act(() => fireEvent.click(buttons[4]));
    await waitFor(() => expect(sliderText(P.width)).toMatch(/^16\.0\b/));
    act(() => fireEvent.click(buttons[5]));
    await says(S.only_near);
  });

  it("previews the walk, no controls", async () => {
    renderWithProviders(<HybridPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

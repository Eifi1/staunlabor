/**
 * The island that drifts away, the page against a mocked engine whose answer is
 * the real engine's (`src/test/experiments.ts`): the plate, the ages and the
 * speeds drawn, every equation explained; the best row, its sliders and what is
 * wrong with another one; the bend, which wants a turn; the clock and a hand on
 * the row's end; a check case's "Set it up"; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { HawaiiPage, HawaiiPreview } from "./hawaii-page";

const T = E.hawaii;
const S = T.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const choose = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const plate = () => screen.findByRole("img", { name: T.view_plate });
const says = (line: string) => screen.getAllByRole("status").some((element) => element.textContent === line);
const slider = (name: string) => Number(screen.getByRole<HTMLInputElement>("slider", { name }).value);

beforeEach(() => {
  mockExperiments();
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

describe("the island that drifts away", () => {
  it("draws the plate, the ages and the speeds, every equation explained, the plate still too slow", async () => {
    renderWithProviders(<HawaiiPage />);
    expect(await plate()).toHaveTextContent(fill(T.scene.pace, { v: "50" }));
    expect(screen.getByRole("img", { name: T.view_ages })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: T.view_speeds })).toHaveTextContent("86 ± 3 mm");
    // Four in the background, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    expect(says(fill(S.slow, { miss: "732" }))).toBe(true);
    expect(screen.queryByRole("slider", { name: T.play.turn })).not.toBeInTheDocument();
  });

  it("sets the best row, and says what is wrong with others", async () => {
    renderWithProviders(<HawaiiPage />);
    await plate();
    press(T.play.fit);
    await waitFor(() => expect(says(fill(S.fits, { miss: "202", least: "202" }))).toBe(true));
    expect([slider(T.play.speed), slider(T.play.azimuth)]).toEqual([88, 299]);
    setSlider(T.play.azimuth, "320");
    await waitFor(() => expect(screen.getAllByRole("status")[0]).toHaveTextContent(S.north.split(".")[0]));
    setSlider(T.play.azimuth, "280");
    await waitFor(() => expect(screen.getAllByRole("status")[0]).toHaveTextContent(S.south.split(".")[0]));
    setSlider(T.play.speed, "120");
    await waitFor(() => expect(screen.getAllByRole("status")[0]).toHaveTextContent(S.fast.split(".")[0]));
  });

  it("misses the bend without a turn", async () => {
    renderWithProviders(<HawaiiPage />);
    await plate();
    press(T.play.fit);
    choose(T.play.reaches.whole);
    await waitFor(() => expect(screen.getAllByRole("status")[0]).toHaveTextContent(S.turn.split(".")[0]));
    setSlider(T.play.turn, "70");
    await waitFor(() => expect(screen.getAllByRole("status")[0]).toHaveTextContent(S.fits.split(".")[0]));
  });

  it("makes the row again as the clock runs down to today", async () => {
    renderWithProviders(<HawaiiPage />);
    const view = await plate();
    const all = view.querySelectorAll("path").length;
    setSlider(T.play.clock, "20");
    await waitFor(() => expect(says(fill(S.past, { t: "20.0", n: "7", all: "28" }))).toBe(true));
    expect(view.querySelectorAll("path").length).toBe(all - 21);
    press("Start again");
    await waitFor(() => expect(says(fill(S.past, { t: "38.7", n: "1", all: "28" }))).toBe(true));
  });

  it("takes the row by its end", async () => {
    renderWithProviders(<HawaiiPage />);
    const view = (await plate()) as unknown as SVGSVGElement;
    // jsdom lays nothing out: the drawing stands on the screen in its own units.
    vi.stubGlobal(
      "DOMPoint",
      class {
        constructor(
          readonly x: number,
          readonly y: number,
        ) {}
        matrixTransform() {
          return this;
        }
      },
    );
    Object.assign(view, { getScreenCTM: () => ({ inverse: () => null }) });
    const grip = view.querySelector('circle[fill="transparent"]') as SVGCircleElement;
    // Without a grip a move over the map does nothing.
    fireEvent.pointerMove(view, { clientX: 72, clientY: 210 });
    expect(slider(T.play.speed)).toBe(50);
    fireEvent.pointerDown(grip, { pointerId: 1 });
    // 300 units west of the hot spot, 0.105 a kilometre, in 38.7 million years.
    fireEvent.pointerMove(view, { clientX: 72, clientY: 210 });
    await waitFor(() => expect([slider(T.play.speed), slider(T.play.azimuth)]).toEqual([74, 270]));
    fireEvent.pointerMove(view, { clientX: 400, clientY: 100 });
    await waitFor(() => expect(slider(T.play.azimuth)).toBe(360));
    fireEvent.pointerUp(view);
    fireEvent.pointerMove(view, { clientX: 72, clientY: 210 });
    expect(slider(T.play.azimuth)).toBe(360);
  });

  it("sets up a case: the Emperor chain's speed on the row with the bend", async () => {
    renderWithProviders(<HawaiiPage />);
    await plate();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    await waitFor(() => expect(slider(T.play.speed)).toBe(65));
    expect(screen.getByRole("radio", { name: T.play.reaches.whole })).toBeChecked();
    expect(slider(T.play.turn)).toBe(78);
  });

  it("previews the best row, no controls", async () => {
    renderWithProviders(<HawaiiPreview paused />);
    expect(await plate()).toHaveTextContent(fill(T.scene.pace, { v: "88" }));
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

/**
 * The winter car's page against the engine's defaults (`src/test/experiments.ts`): the two cars and the chart, every equation explained;
 * short trips, long ones, a trip longer than the battery lasts, a day like the summer's, a car that is not heated; the socket and the
 * heat pump; the check cases' "Set it up"; the drive in motion; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { useTried } from "./tried";
import { WinterrangePage, WinterrangePreview } from "./winterrange-page";

const F = E.winterrange;
const P = F.play;
const S = P.status;
/** A status line with its values. */
const line = (text: string, values: Record<string, string>) =>
  Object.entries(values).reduce((said, [key, value]) => said.replaceAll(`{{${key}}}`, value), text);
const says = (...texts: string[]) =>
  waitFor(() => expect(screen.getAllByRole("status").map((element) => element.textContent)).toContain(texts.join(" ")));
const road = () => screen.findByRole("img", { name: F.view_road });
const COLD = { temperature: "\u221210", summer: "450" };
const START = [
  line(S.less, { ...COLD, range: "276", percent: "39" }),
  line(S.heating, { more: "8.4", heating: "5.6" }),
  line(S.cold, { cabin: "19" }),
];

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("the electric car in winter", () => {
  it("draws the two cars and the chart, every equation explained", async () => {
    renderWithProviders(<WinterrangePage />);
    expect(await road()).toBeInTheDocument();
    expect(screen.getByRole("img", { name: F.view_chart })).toBeInTheDocument();
    // Three in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    await says(...START);
    // Both batteries empty; nine whole trips of 30 km in 276.
    for (const charge of screen.getAllByTestId("charge")) expect(Number(charge.getAttribute("width"))).toBe(0);
    expect(screen.getAllByTestId("trip")).toHaveLength(9);
  });

  it("goes farther on long trips, and the car is warm on arrival", async () => {
    renderWithProviders(<WinterrangePage />);
    await road();
    setSlider(P.trip_km, 200);
    await says(
      line(S.less, { ...COLD, range: "318", percent: "29" }),
      line(S.heating, { more: "5.5", heating: "2.7" }),
    );
  });

  it("says when the battery does not last for one trip", async () => {
    renderWithProviders(<WinterrangePage />);
    await road();
    setSlider(P.trip_km, 200);
    setSlider(P.speed_km_h, 130);
    setSlider(P.outside_c, -20);
    await waitFor(() =>
      expect(screen.getAllByRole("status").some((element) => element.textContent?.endsWith(S.one_go))).toBe(true),
    );
    expect(screen.queryByTestId("trip")).not.toBeInTheDocument();
  });

  it("goes as far as in summer on a summer's day, and does not heat a car that is warm enough", async () => {
    renderWithProviders(<WinterrangePage />);
    await road();
    setSlider(P.outside_c, 20);
    await says(line(S.same, { range: "450" }));
    setSlider(P.cabin_c, 15);
    setSlider(P.outside_c, 16);
    await waitFor(() =>
      expect(screen.getAllByRole("status").some((element) => element.textContent?.endsWith(S.unheated))).toBe(true),
    );
  });

  it("wins back a part at the socket, and a part with a heat pump", async () => {
    renderWithProviders(<WinterrangePage />);
    await road();
    act(() => fireEvent.click(screen.getByRole("radio", { name: P.pump })));
    await waitFor(() => expect(screen.getAllByText(/^296\s*km$/).length).toBeGreaterThan(0));
    act(() => fireEvent.click(screen.getByRole("radio", { name: P.plain })));
    act(() => fireEvent.click(screen.getByRole("switch", { name: P.preheated })));
    await waitFor(() => expect(screen.getAllByText(/^328\s*km$/).length).toBeGreaterThan(0));
  });

  it("sets up the check cases", async () => {
    renderWithProviders(<WinterrangePage />);
    await road();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    await says(
      line(S.less, { ...COLD, range: "309", percent: "31" }),
      line(S.heating, { more: "6.1", heating: "3.3" }),
    );
    act(() => fireEvent.click(buttons[0]));
    await says(...START);
  });

  it("drives both cars until their batteries are empty", async () => {
    let next: FrameRequestCallback | null = null;
    let now = performance.now() + 60_000;
    vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => {
      next = callback;
      return 1;
    });
    vi.stubGlobal("cancelAnimationFrame", () => {
      next = null;
    });
    const frame = () =>
      act(() => {
        const callback = next;
        next = null;
        now += 50;
        callback?.(now);
      });
    renderWithProviders(<WinterrangePage />);
    await road();
    act(() => fireEvent.click(screen.getByRole("button", { name: "Start" })));
    for (let k = 0; k < 20; k += 1) frame();
    // On the way both still have some charge, the summer's car the more.
    const [summer, winter] = screen.getAllByTestId("charge").map((bar) => Number(bar.getAttribute("width")));
    expect(winter).toBeGreaterThan(0);
    expect(summer).toBeGreaterThan(winter);
    // Any change puts them where they end.
    setSlider(P.trip_km, 60);
    await waitFor(() =>
      expect(screen.getAllByTestId("charge").map((bar) => Number(bar.getAttribute("width")))).toEqual([0, 0]),
    );
  });

  it("previews the two cars, no controls", async () => {
    renderWithProviders(<WinterrangePreview paused />);
    expect(await road()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

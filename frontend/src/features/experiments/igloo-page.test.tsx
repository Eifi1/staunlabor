/**
 * The page of the snow house against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the scene, the chart, every equation
 * explained; just above freezing at first; without the lamp far below it;
 * nobody at all; behind solid ice; a wall too thick, which melts; a check
 * case's "Set it up"; the big fire until the wall stops melting; and the preview.
 *
 * The melting runs on frames stepped by hand: the kit takes at most 50 ms a
 * frame, so on a busy machine the wall's days would outlast any real wait.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { IglooPage, IglooPreview } from "./igloo-page";

const P = E.igloo;
const S = P.play.status;
const fill = (text: string, values: Record<string, string>) =>
  Object.entries(values).reduce((all, [key, value]) => all.replace(`{{${key}}}`, value), text);
const said = (text: string) => waitFor(() => expect(screen.getByText(text)).toBeInTheDocument());
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const scene = () => screen.findByRole("img", { name: P.view_scene });

/** Steps the browser's frames by hand, each drawn before the next: `run(n)` plays `n` of a twentieth of a second. */
function frames() {
  let next: FrameRequestCallback | null = null;
  let now = 1000;
  vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => {
    next = callback;
    return 1;
  });
  vi.stubGlobal("cancelAnimationFrame", () => {
    next = null;
  });
  return (n: number) => {
    for (let i = 0; i < n; i += 1) {
      act(() => {
        const callback = next;
        next = null;
        now += 50;
        callback?.(now);
      });
    }
  };
}

beforeEach(() => {
  mockExperiments();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("how snow keeps one warm", () => {
  it("draws the house and the chart, every equation explained, just above freezing at first", async () => {
    renderWithProviders(<IglooPage />);
    const view = await scene();
    expect(view.querySelectorAll("[data-person]")).toHaveLength(2);
    expect(view.querySelectorAll("[data-flame]")).toHaveLength(1);
    expect(view.querySelectorAll("[data-began]")).toHaveLength(0);
    const chart = screen.getByRole("img", { name: P.view_chart });
    expect(chart.querySelectorAll("polyline")).toHaveLength(2);
    expect(chart.querySelectorAll("[data-holds]")).toHaveLength(1);
    // Three in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    await said(fill(S.warm, { air: "4.5", warmer: "44.5" }));
    expect(screen.getByText(P.measured.caption)).toBeInTheDocument();
  });

  it("falls far below freezing without the lamp, and to the cold outside with nobody in it", async () => {
    renderWithProviders(<IglooPage />);
    const view = await scene();
    press(P.play.lamp_off);
    await said(fill(S.cold, { air: "−25.5", warmer: "14.5" }));
    expect(view.querySelectorAll("[data-flame]")).toHaveLength(0);
    setSlider(P.play.people, "0");
    await said(S.nobody);
    expect(screen.getByText(P.play.holds_all)).toBeInTheDocument();
  });

  it("keeps the cold in behind solid ice", async () => {
    renderWithProviders(<IglooPage />);
    await scene();
    setSlider(P.play.density, "917");
    await said(fill(S.cold, { air: "−25.3", warmer: "14.7" }));
  });

  it("melts a wall that is too thick, and gets no warmer than 8.2 °C", async () => {
    renderWithProviders(<IglooPage />);
    await scene();
    for (const wall of ["20", "60"]) {
      setSlider(P.play.wall, wall);
      await said(fill(S.melting, { air: "8.2" }));
    }
  });

  it("sets up the check case of two people alone", async () => {
    renderWithProviders(<IglooPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    await said(fill(S.cold, { air: "−25.5", warmer: "14.5" }));
  });

  it("melts under the big fire until the wall lets out all the heat", async () => {
    const run = frames();
    renderWithProviders(<IglooPage />);
    const view = await scene();
    press(P.play.big_fire);
    await said(fill(S.melting, { air: "16.5" }));
    // Twelve days at a day a second.
    run(13 * 20);
    await said(fill(S.settled, { left: "7.4" }));
    expect(view.querySelectorAll("[data-began]")).toHaveLength(1);
  });

  it("previews the melting wall, no controls", async () => {
    renderWithProviders(<IglooPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

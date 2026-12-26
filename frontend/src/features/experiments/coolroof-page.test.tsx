/**
 * The cool roof's page against the engine's defaults (`src/test/experiments.ts`): the drawings, every equation explained; the three
 * paints, the damp night with its dew and the roof too hot for a number; the day running out on faked frames; the check cases'
 * "Set it up"; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { CoolroofPage, CoolroofPreview } from "./coolroof-page";

const X = E.coolroof;
const S = X.play.status;
const NBSP = "\u00a0";
const HOUR = `${X.play.hour} (h)`;
const HUMIDITY = `${X.play.humidity_pct} (%)`;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
/** The kit's stat tiles have status regions of their own, so all of them are read together. */
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent)
    .join(" ");
const typeIn = (name: string, value: string) => {
  const box = screen.getByRole("textbox", { name });
  act(() => fireEvent.change(box, { target: { value } }));
  act(() => fireEvent.blur(box));
};
const choose = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const scene = () => screen.findByRole("img", { name: X.view_scene });

beforeEach(() => {
  mockExperiments();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("cooler than the air, in full sun", () => {
  it("draws the roof, its day and the window, every equation explained", async () => {
    renderWithProviders(<CoolroofPage />);
    expect((await scene()).textContent).toContain(`26.1${NBSP}°C`);
    for (const name of [X.view_day, X.view_spectrum]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Three in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(10);
    expect(status()).toContain(fill(S.day, { apart: "3.9" }));
    // The sun, the sky and the air's heat go down, what is reflected and what is radiated up.
    expect(screen.getAllByTestId("down")).toHaveLength(3);
    expect(screen.getAllByTestId("up")).toHaveLength(2);
    expect(screen.queryByTestId("film")).not.toBeInTheDocument();
  });

  it("gets warmer than the air in ordinary white and in black", async () => {
    renderWithProviders(<CoolroofPage />);
    await scene();
    choose(X.play.ordinary);
    expect(status()).toContain(fill(S.warmer, { apart: "12.4" }));
    // Now the air carries heat away.
    expect(screen.getAllByTestId("down")).toHaveLength(2);
    choose(X.play.black);
    expect(status()).toContain(fill(S.warmer, { apart: "48.1" }));
    choose(X.play.special);
    expect(status()).toContain(fill(S.day, { apart: "3.9" }));
  });

  it("speaks of dew in a damp night, and names no temperature above 100 °C", async () => {
    renderWithProviders(<CoolroofPage />);
    await scene();
    typeIn(HUMIDITY, "90");
    typeIn(HOUR, "0");
    expect(status()).toContain(fill(S.night, { apart: "2.8" }));
    expect(status()).toContain(fill(S.dew, { dew: `28.2${NBSP}°C` }));
    // Under the film, black, in still air, at noon.
    act(() => fireEvent.click(screen.getByRole("switch", { name: new RegExp(X.play.film) })));
    expect(screen.getByTestId("film")).toBeInTheDocument();
    choose(X.play.black);
    typeIn(`${X.play.wind_m_s} (m/s)`, "0");
    typeIn(HOUR, "12");
    expect(status()).toContain(S.beyond);
    expect(document.body.textContent).toContain(X.play.apart_beyond);
    expect((await scene()).textContent).toContain(`>${NBSP}100${NBSP}°C`);
  });

  it("runs from noon to midnight and stops there", async () => {
    // The frames are taken by hand: each call lets 100 ms pass.
    let now = 0;
    let waiting: FrameRequestCallback[] = [];
    vi.stubGlobal("requestAnimationFrame", (call: FrameRequestCallback) => waiting.push(call));
    vi.stubGlobal("cancelAnimationFrame", () => {});
    const pass = (frames: number) => {
      for (let k = 0; k < frames; k += 1) {
        const calls = waiting;
        waiting = [];
        now += 100;
        act(() => calls.forEach((call) => call(now)));
      }
    };
    renderWithProviders(<CoolroofPage />);
    await scene();
    act(() => fireEvent.click(screen.getByRole("button", { name: "Start" })));
    // Half a day in 8 seconds; a frame may count for less than its time.
    pass(200);
    expect((await scene()).textContent).toContain("24:00");
    expect(status()).toContain(fill(S.night, { apart: "5.0" }));
  }, 60_000);

  it("sets up the standard's black surface and the measured night from their check cases", async () => {
    renderWithProviders(<CoolroofPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    expect((await scene()).textContent).toContain(`82.5${NBSP}°C`);
    act(() => fireEvent.click(buttons[3]));
    expect((await scene()).textContent).toContain("0:00");
    expect(document.body.textContent).toContain(X.play.least_any);
  });

  it("previews the roof at noon, no controls", async () => {
    renderWithProviders(<CoolroofPreview paused />);
    expect((await scene()).textContent).toContain("12:00");
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

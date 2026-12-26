/**
 * The kite's page against the engine's defaults (`src/test/experiments.ts`): the drawings, every equation explained; the kite at rest
 * at 48°, hardly steeper in twice the wind, on the ground in too little of it or too heavy; the line pulled in and let out, frame by
 * frame; the restart; the check cases' "Set it up"; and the preview.
 *
 * Read for a reader who asked for reduced motion: the page then opens on the kite at rest, and a change shows where it comes to rest,
 * so only the three tests of the hand wait for frames.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { formatNumber } from "@/shared/lib/format";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { KiteflyPage, KiteflyPreview } from "./kitefly-page";
import { atRest, figures, type Setup } from "./simulate/kitefly";
import { useTried } from "./tried";

const K = E.kitefly;
const T = K.play.status;
const PAGE: Setup = { wind_m_s: 5, tilt_deg: 15, mass_kg: 0.15, reel_m_s: 2 };
const fill = (text: string, values: Record<string, string>) =>
  Object.entries(values).reduce((line, [key, value]) => line.replace(`{{${key}}}`, value), text);
const n = (value: number, digits: number) => formatNumber(value, digits, "en");
/** What stands in the page's own status line; the kit's tiles have empty ones of their own. */
const texts = () => screen.getAllByRole("status").map((element) => element.textContent);
const says = (text: string, timeout = 5000) => waitFor(() => expect(texts()).toContain(text), { timeout });
const sky = () => screen.findByRole("img", { name: K.view_sky });
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));

/** The line that tells where the kite of this setting rests on 30 m of line. */
function rests(change: Partial<Setup>): string {
  const setup = { ...PAGE, ...change };
  const f = figures(setup);
  return fill(T.rests, { angle: n(f.angle_deg, 0), height: n(atRest(setup, 30).y_m, 0), pull: n(f.pull_n, 1) });
}
const lies = (least: number) => fill(T.lies, { least: n(least, 1) });

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: query === "(prefers-reduced-motion: reduce)",
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
});
afterEach(() => vi.unstubAllGlobals());

describe("the kite on its line", () => {
  it("opens with the kite at rest at 48°, the drawings there and every equation explained", async () => {
    renderWithProviders(<KiteflyPage />);
    expect(await sky()).toBeInTheDocument();
    for (const name of [K.view_forces, K.view_chart, K.view_trick]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // Four in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    await says(fill(T.rests, { angle: "48", height: "22", pull: "5.0" }));
  });

  it("pulls much harder in twice the wind and stands hardly higher", async () => {
    renderWithProviders(<KiteflyPage />);
    await sky();
    setSlider(K.play.wind, "10");
    await says(fill(T.rests, { angle: "55", height: "25", pull: "23.6" }));
  });

  it("lies on the ground in too little wind, and when it is too heavy", async () => {
    renderWithProviders(<KiteflyPage />);
    await sky();
    setSlider(K.play.wind, "2");
    await says(lies(2.65));
    setSlider(K.play.wind, "4.5");
    await says(rests({ wind_m_s: 4.5 }));
    setSlider(K.play.mass, "500");
    await says(lies(4.84));
  });

  it("climbs from the ground as the line is pulled in", { timeout: 180_000 }, async () => {
    renderWithProviders(<KiteflyPage />);
    await sky();
    setSlider(K.play.wind, "2");
    await says(lies(2.65));
    pick(K.play.reel_in);
    await says(T.rises_in, 60_000);
  });

  it("sinks as the line runs out", { timeout: 180_000 }, async () => {
    renderWithProviders(<KiteflyPage />);
    await sky();
    pick(K.play.reel_out);
    await says(T.sinks_out, 60_000);
  });

  it("names no lesser wind as the cause while the kite falls in a weak one", { timeout: 180_000 }, async () => {
    renderWithProviders(<KiteflyPage />);
    await sky();
    pick(K.play.reel_out);
    setSlider(K.play.wind, "2");
    await says(T.sinks, 60_000);
  });

  it("lets the kite go again, low over the ground and the hand holding", async () => {
    renderWithProviders(<KiteflyPage />);
    await sky();
    act(() => fireEvent.click(screen.getByRole("button", { name: K.play.again })));
    await says(T.level);
    expect(screen.getByRole("radio", { name: K.play.reel_hold })).toBeChecked();
  });

  it("sets up the check cases, the kite at rest", async () => {
    renderWithProviders(<KiteflyPage />);
    await sky();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    await says(rests({ tilt_deg: 10 }));
    act(() => fireEvent.click(buttons[4]));
    await says(lies(2.65));
  });

  it("previews the kite, no controls", async () => {
    renderWithProviders(<KiteflyPreview paused />);
    expect(await sky()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

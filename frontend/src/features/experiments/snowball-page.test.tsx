/**
 * The page of the Earth as a snowball against the engine's defaults (`src/test/experiments.ts`): the drawings, every equation
 * explained; today's ice at rest; the ice that runs to the equator under a Sun at 94 percent, stays there under today's and goes with
 * the volcanoes' gas; an edge set down by hand; the ice on its way; the check cases' "Set it up"; and the preview.
 *
 * Most is read for a reader who asked for reduced motion, for whom the ice is at once where it rests, so no frame has to be waited for.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { formatNumber } from "@/shared/lib/format";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { SnowballPage, SnowballPreview } from "./snowball-page";
import { useTried } from "./tried";

const S = E.snowball;
const T = S.play.status;
const fill = (text: string, values: Record<string, string>) =>
  Object.entries(values).reduce((line, [key, value]) => line.replace(`{{${key}}}`, value), text);
const n = (value: number) => formatNumber(value, 1, "en");
/** What stands in the page's own status line; the kit's tiles have empty ones of their own. */
const texts = () => screen.getAllByRole("status").map((element) => element.textContent);
const says = (text: string) => waitFor(() => expect(texts()).toContain(text));
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const globe = () => screen.findByRole("img", { name: S.view_globe });
const sun = (pct: string) => fill(S.play.sun_button, { pct });

function askForMotion(reduced: boolean) {
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: reduced && query === "(prefers-reduced-motion: reduce)",
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
}

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
  askForMotion(true);
});
afterEach(() => vi.unstubAllGlobals());

describe("the Earth as a snowball", () => {
  it("opens with today's ice at rest, the drawings there and every equation explained", async () => {
    renderWithProviders(<SnowballPage />);
    expect(await globe()).toBeInTheDocument();
    for (const name of [S.view_loop, S.view_edge]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Three in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    expect(screen.getAllByTestId("cap")).toHaveLength(2);
    await says(fill(T.rests, { lat: n(71.6), mean: n(14.9) }));
    expect(screen.getByRole("button", { name: S.play.gas_button })).toBeDisabled();
  });

  it("finds the ice a new hold under a slightly dimmer Sun", async () => {
    renderWithProviders(<SnowballPage />);
    await globe();
    setSlider(S.play.sun, "96");
    await says(fill(T.rests, { lat: n(50.1), mean: n(3.4) }));
  });

  it("freezes over at 94 percent, stays frozen under today's Sun and thaws with the volcanoes' gas", async () => {
    renderWithProviders(<SnowballPage />);
    await globe();
    press(sun("94"));
    await says(fill(T.frozen, { mean: n(-41.8), thaw: n(128.5) }));
    press(sun("100"));
    await says(fill(T.frozen, { mean: n(-37.7), thaw: n(128.5) }));
    press(S.play.gas_button);
    await says(fill(T.bare, { mean: n(38.0) }));
    expect(screen.queryByTestId("cap")).not.toBeInTheDocument();
    press(S.play.today);
    await says(fill(T.rests, { lat: n(71.6), mean: n(14.9) }));
  });

  it("says where an edge set down by hand would go", async () => {
    renderWithProviders(<SnowballPage />);
    await globe();
    setSlider(S.play.edge, "14");
    await says(fill(T.grows_all, { lat: n(14) }));
    setSlider(S.play.edge, "15");
    await says(fill(T.melts_to, { lat: n(15), goal: n(71.6) }));
    setSlider(S.play.edge, "80");
    await says(fill(T.grows_to, { lat: n(80), goal: n(71.6) }));
    setSlider(S.play.edge, "90");
    await says(fill(T.bare, { mean: n(16.4) }));
  });

  it("lets the ice run to its new place, frame by frame", { timeout: 180_000 }, async () => {
    askForMotion(false);
    renderWithProviders(<SnowballPage />);
    await globe();
    // An ice-free Earth's gas: from the small cap the ice melts away within some two seconds.
    setSlider(S.play.gas, "60");
    await waitFor(() => expect(texts().join(" ")).toContain(T.melts_all.split("{{lat}}")[1]));
    await waitFor(() => expect(texts()).toContain(fill(T.bare, { mean: n(48.0) })), { timeout: 60_000 });
  });

  it("sets up the check cases, the ice standing still", async () => {
    renderWithProviders(<SnowballPage />);
    await globe();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[2]));
    expect(screen.getByRole("slider", { name: S.play.sun })).toHaveValue("128");
    expect(screen.getByRole("slider", { name: S.play.edge })).toHaveValue("0");
    await says(fill(T.frozen, { mean: n(-18.5), thaw: n(128.5) }));
    act(() => fireEvent.click(buttons[3]));
    expect(screen.getByRole("slider", { name: S.play.gas })).toHaveValue("-9.6");
  });

  it("previews the running ice, no controls", async () => {
    renderWithProviders(<SnowballPreview paused />);
    expect(await globe()).toBeInTheDocument();
    expect(screen.getAllByTestId("cap")).toHaveLength(2);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

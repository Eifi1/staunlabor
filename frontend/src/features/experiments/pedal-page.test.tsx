/**
 * Power from the legs' page against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the bicycle, the power chart and the
 * trick's chart, every equation explained; the fit adult boiling the cup in
 * 24 min 44 s; the labourer's 39 min 9 s and the cyclist's 4 min 17 s; at
 * 60 rpm 97 N with the heater and 4 N without; the bulb at its 12 V on 72 W;
 * a cup that never boils at 30 rpm; too light a load for a rider's power; the
 * check cases' "Set it up"; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { PedalPage, PedalPreview } from "./pedal-page";
import { useTried } from "./tried";

const P = E.pedal;
const S = P.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
/** The play's line under the controls: the pace, who keeps it up, the cup and the lamps. */
const status = () => screen.getAllByRole("status").find((element) => element.textContent?.includes(" W"))?.textContent;
const pace = (rpm: string, force: string, power: string) => fill(S.pace, { rpm, force, power });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const flip = (name: string) => act(() => fireEvent.click(screen.getByRole("switch", { name })));
const scene = () => screen.findByRole("img", { name: P.view_scene });

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
  // jsdom has no matchMedia; here it answers as a reader's browser who asked for reduced motion.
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

describe("power from the legs", () => {
  it("draws the bicycle and both charts, every equation explained; the fit adult boils the cup in 24 min 44 s", async () => {
    renderWithProviders(<PedalPage />);
    await scene();
    expect(screen.getByRole("img", { name: P.view_chart })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: P.view_trick })).toBeInTheDocument();
    // Seven in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(15);
    const boils = fill(S.boils, { heat: "81", time: "24 min 44 s", kcal: "142" });
    expect(status()).toBe(`${pace("59", "95", "100")} ${S.who.fit} ${boils}`);
    expect(screen.getByText(P.model.loads_numbers)).toBeInTheDocument();
    expect(screen.getByText(P.sweet.numbers)).toBeInTheDocument();
  });

  it("takes the labourer 39 min 9 s and 168 kcal, the elite cyclist 4 min 17 s and 108 kcal", async () => {
    renderWithProviders(<PedalPage />);
    await scene();
    press(P.play.rider.labourer);
    const slow = fill(S.boils, { heat: "60", time: "39 min 9 s", kcal: "168" });
    await waitFor(() => expect(status()).toBe(`${pace("51", "83", "75")} ${S.who.labourer} ${slow}`));
    press(P.play.rider.cyclist);
    const fast = fill(S.boils, { heat: "365", time: "4 min 17 s", kcal: "108" });
    await waitFor(() => expect(status()).toBe(`${pace("125", "198", "440")} ${S.who.cyclist} ${fast}`));
  });

  it("at 60 rpm the heater asks 97 N of a pedal; switched off, only the friction's 4 N are left", async () => {
    renderWithProviders(<PedalPage />);
    await scene();
    setSlider(P.play.cadence, "60");
    const boils = fill(S.boils, { heat: "84", time: "23 min 29 s", kcal: "140" });
    await waitFor(() => expect(status()).toBe(`${pace("60", "97", "104")} ${S.who.fit} ${boils}`));
    flip(P.play.heater);
    await waitFor(() => expect(status()).toBe(`${pace("60", "4", "4")} ${S.who.labourer} ${S.free}`));
  });

  it("keeps the 60 W bulb at its 12 V on 72 W at the pedals, as a labourer can for a shift", async () => {
    renderWithProviders(<PedalPage />);
    await scene();
    expect(screen.getByRole("button", { name: P.play.rated })).toBeDisabled();
    flip(P.play.heater);
    flip(P.play.bulb);
    press(P.play.rated);
    const lamps = fill(S.lamps, { share: "100" });
    await waitFor(() => expect(status()).toBe(`${pace("68", "59", "72")} ${S.who.labourer} ${lamps}`));
  });

  it("never boils the cup at 30 rpm: 21 W hold it at 62 °C", async () => {
    renderWithProviders(<PedalPage />);
    await scene();
    setSlider(P.play.cadence, "30");
    const never = fill(S.never, { heat: "21", hottest: "62" });
    await waitFor(() => expect(status()).toBe(`${pace("30", "50", "27")} ${S.who.labourer} ${never}`));
  });

  it("cannot take a rider's power with nothing switched on: the pedals spin at the fastest cadence", async () => {
    renderWithProviders(<PedalPage />);
    await scene();
    flip(P.play.heater);
    press(P.play.rider.fit);
    const capped = fill(S.capped, { rpm: "130", power: "9" });
    await waitFor(() => expect(status()).toBe(`${pace("130", "4", "9")} ${S.who.labourer} ${capped} ${S.free}`));
  });

  it("sets up the 60 rpm case and the fit adult's again", async () => {
    renderWithProviders(<PedalPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    await waitFor(() => expect(status()).toContain(pace("60", "97", "104")));
    act(() => fireEvent.click(buttons[5]));
    await waitFor(() => expect(status()).toContain(pace("59", "95", "100")));
  });

  it("previews the rider at the cup, no controls", async () => {
    renderWithProviders(<PedalPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

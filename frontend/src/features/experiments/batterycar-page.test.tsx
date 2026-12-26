/**
 * The page about petrol and batteries against the engine's defaults (`src/test/experiments.ts`): the drawings, every equation explained;
 * the drive on faked frames, the fuel's box shrinking; the aeroplane and a range no battery reaches; a check case's "Set it up"; the
 * preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, within } from "@testing-library/react";
import { E, legends, mockExperiments } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { BatterycarPage, BatterycarPreview } from "./batterycar-page";

const X = E.batterycar;
const S = X.status;
/** Hard spaces as plain ones: the page's text and the locale's are compared alike. */
const plain = (words: string | null) => (words ?? "").replace(/\u00a0/g, " ");
const page = () => plain(document.body.textContent);
/** A sentence of the locale with its figures in. */
const filled = (words: string, values: Record<string, string>) =>
  plain(Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), words));
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const field = (name: string) => screen.getByRole<HTMLInputElement>("textbox", { name });
const typeIn = (name: string, value: string) => {
  act(() => fireEvent.change(field(name), { target: { value } }));
  act(() => fireEvent.blur(field(name)));
};
const lanes = () => screen.findByRole("img", { name: X.view_lanes_car });
/** The side of the fuel's box, px. */
const fuelBox = () => Number(screen.getByTestId("fuel-lane").querySelector("rect")?.getAttribute("width"));

/** Frames taken by hand: each lets 50 ms pass, a hundred-and-sixtieth of the way. */
function fakeFrames() {
  let now = 0;
  let waiting: FrameRequestCallback[] = [];
  vi.stubGlobal("requestAnimationFrame", (call: FrameRequestCallback) => waiting.push(call));
  vi.stubGlobal("cancelAnimationFrame", () => {});
  return (frames: number) => {
    for (let k = 0; k < frames; k += 1) {
      const calls = waiting;
      waiting = [];
      now += 50;
      act(() => calls.forEach((call) => call(now)));
    }
  };
}

beforeEach(() => {
  mockExperiments();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("a kilo of petrol, 23 kilos of battery", () => {
  it("draws both cars, the masses and a kilogram's work, every equation explained", async () => {
    renderWithProviders(<BatterycarPage />);
    expect(await lanes()).toBeInTheDocument();
    for (const name of [X.view_chart, X.view_kilo]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Three in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(10);
    expect(page()).toContain(filled(S.start_car, { km: "500", battery: "465 kg", fuel: "18 kg" }));
    expect(page()).toContain(filled(X.verdict.ratio_car, { ratio: "23" }));
    expect(page()).toContain(filled(X.verdict.people, { people: "6.2" }));
  });

  it("drives until both are empty: the battery weighs what it did, the fuel is gone", async () => {
    const pass = fakeFrames();
    renderWithProviders(<BatterycarPage />);
    await lanes();
    const full = fuelBox();
    press("Start");
    pass(80);
    expect(fuelBox()).toBeLessThan(0.8 * full);
    expect(fuelBox()).toBeGreaterThan(0.6 * full);
    pass(90);
    expect(fuelBox()).toBe(0);
    expect(page()).toContain(filled(S.done_car, { km: "500", battery: "465 kg" }));
  }, 60_000);

  it("takes the aeroplane, and says so where no battery gets so far", async () => {
    renderWithProviders(<BatterycarPage />);
    await lanes();
    pick(X.play.vehicles.plane);
    const planes = screen.getByRole("img", { name: X.view_lanes_plane });
    expect(field(`${X.play.range_km} (km)`).value).toBe("300");
    expect(page()).toContain(filled(X.verdict.times, { times: "0.81" }));
    typeIn(`${X.play.range_km} (km)`, "600");
    expect(page()).toContain(plain(X.verdict.box_stops));
    typeIn(`${X.play.range_km} (km)`, "700");
    expect(page()).toContain(filled(S.none_plane, { km: "700", furthest: "668" }));
    expect(within(planes).getByText(X.view.none)).toBeInTheDocument();
    pick(X.play.vehicles.car);
    expect(page()).toContain(filled(S.start_car, { km: "500", battery: "465 kg", fuel: "18 kg" }));
  });

  it("follows a better battery typed in", async () => {
    renderWithProviders(<BatterycarPage />);
    await lanes();
    typeIn(`${X.play.battery_wh_kg} (Wh/kg)`, "312");
    expect(page()).toContain(filled(S.start_car, { km: "500", battery: "220 kg", fuel: "18 kg" }));
    expect(page()).toContain(filled(X.verdict.ratio_car, { ratio: "11" }));
  });

  it("sets up the aeroplane from its check case", async () => {
    renderWithProviders(<BatterycarPage />);
    await lanes();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    expect(screen.getByRole("img", { name: X.view_lanes_plane })).toBeInTheDocument();
    expect(field(`${X.play.electric} (%)`).value).toMatch(/^73/);
  });

  it("previews both cars, no controls", async () => {
    renderWithProviders(<BatterycarPreview paused />);
    expect(await lanes()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

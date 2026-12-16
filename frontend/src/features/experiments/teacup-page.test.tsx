/**
 * The tea leaves in the cup against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the cylinder from above and cut from
 * the side, still at first, every equation explained; a stir that sets the
 * water turning and the floor's water flowing inwards, with the layer and the
 * spin-down time the engine gives; the cylinder turned, the flow outwards, and
 * stopped; the depth's slider; and a check case's "Set it up".
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { formatNumber } from "@/shared/lib/format";
import { figures, makeCup, stir, turn } from "./simulate/teacup";
import { TeacupPage } from "./teacup-page";
import { useTried } from "./tried";

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

const T = E.teacup;
const P = T.play;
const fill = (text: string, values: Record<string, string | number>) =>
  Object.entries(values).reduce((out, [key, value]) => out.replaceAll(`{{${key}}}`, String(value)), text);
const fmt = (value: number, digits: number) => formatNumber(value, digits, "en-GB");
const ready = () => screen.findByRole("img", { name: T.view.top });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));

describe("the tea leaves in the cup", () => {
  it("draws the cylinder from above and cut through, still at first, every equation explained", async () => {
    renderWithProviders(<TeacupPage />);
    await ready();
    expect(screen.getByRole("img", { name: T.view.side })).toBeInTheDocument();
    expect(screen.getByText(P.status.still)).toBeInTheDocument();
    expect(screen.getByText(fill(P.side, { times: 20 }))).toBeInTheDocument();
    // At 30 turns a minute: 0.57 mm thick, inwards fastest 0.44 mm up, parallel again from 1.78 mm, 10.1 cm/s at the rim.
    expect(
      screen.getByText(fill(T.sweet.now, { rpm: "30", delta: "0.57", peak: "0.44", parallel: "1.78", inflow: "10.1" })),
    ).toBeInTheDocument();
    // Seven in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(15);
  });

  it("stirred, turns the water at 30 rpm over a still floor and sends the floor's water inwards", async () => {
    renderWithProviders(<TeacupPage />);
    await ready();
    press(P.stir);
    expect(screen.getByText(P.status.stirred)).toBeInTheDocument();
    const shown = figures(makeCup(30, 0.1), stir(makeCup(30, 0.1)), 0);
    expect(screen.getByText(fmt(shown.layer_m * 1000, 2))).toBeInTheDocument();
    expect(screen.getAllByText(fmt(shown.spin_s, 0)).length).toBeGreaterThan(0);
    expect(screen.getByText(fmt(shown.inflow_m_s * 100, 1))).toBeInTheDocument();
    expect(fmt(shown.spin_s, 0)).toBe("56");
    expect(fmt(shown.upflow_m_s * 1000, 2)).toBe("1.78");
  });

  it("turns the cylinder, sends the floor's water outwards, and stops it again", async () => {
    renderWithProviders(<TeacupPage />);
    await ready();
    press(P.turn);
    expect(screen.getByText(P.status.spun)).toBeInTheDocument();
    const shown = figures(makeCup(30, 0.1), turn(makeCup(30, 0.1), 0), 0);
    expect(screen.getByText(fmt(shown.inflow_m_s * 100, 1))).toBeInTheDocument();
    expect(shown.inflow_m_s).toBeLessThan(0);
    press(P.brake);
    // The water had hardly begun to turn: stopped, the floor no longer outruns it.
    expect(screen.queryByText(P.status.spun)).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: P.turn })).toBeInTheDocument();
  });

  it("takes a deeper water as a longer spin-down", async () => {
    renderWithProviders(<TeacupPage />);
    await ready();
    setSlider(P.depth, "20");
    await waitFor(() => expect(sliderText(P.depth)).toContain("20.0"));
    // Twice as deep, twice as long: 113 s.
    const deeper = figures(makeCup(30, 0.2), stir(makeCup(30, 0.2)), 0).spin_s;
    expect(fmt(deeper, 0)).toBe("113");
    expect(screen.getAllByText(fmt(deeper, 0)).length).toBeGreaterThan(0);
  });

  it("sets up the cylinder turned from rest for its check case", async () => {
    renderWithProviders(<TeacupPage />);
    await ready();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[2]));
    expect(await screen.findByText(P.status.spun)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: P.brake })).toBeInTheDocument();
  });
});

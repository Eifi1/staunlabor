/**
 * The drinking bird against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the bird from the side in the page's room,
 * dipping every 9.8 s, every equation explained, the trick's numbers; the
 * humidity's slider taking it to a standstill, which lets the held chart out;
 * the temperature's slider; and a check case's "Set it up".
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, showAnswer, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { formatNumber } from "@/shared/lib/format";
import { BirdPage } from "./bird-page";
import { figures } from "./simulate/bird";
import { useTried } from "./tried";

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

const B = E.bird;
const P = B.play;
const fill = (text: string, values: Record<string, string | number>) =>
  Object.entries(values).reduce((out, [key, value]) => out.replaceAll(`{{${key}}}`, String(value)), text);
const fmt = (value: number, digits: number) => formatNumber(value, digits, "en-GB");
const ready = () => screen.findByText(fill(P.works, { interval: "9.8", dips: "6.1" }));

describe("the drinking bird", () => {
  it("draws the bird in the page's room, dipping every 9.8 s, every equation explained", async () => {
    renderWithProviders(<BirdPage />);
    await ready();
    expect(screen.getByRole("img", { name: /drinking bird/ })).toBeInTheDocument();
    expect(sliderText(P.air)).toContain("22.5");
    expect(sliderText(P.humidity)).toContain("50");
    expect(screen.getByText(fill(P.caption, { tip: "7.4" }))).toBeInTheDocument();
    // Eight in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(15);
  });

  it("states the trick: half a degree of a 6.7-degree wet bulb tips the bird", async () => {
    renderWithProviders(<BirdPage />);
    await ready();
    const values = {
      air: "22.5",
      humidity: "50",
      slope: "2.09",
      wet: "15.8",
      depression: "6.7",
      most: "96.3",
      tip: "7.4",
      need: "0.47",
      carnot: "2.3",
      working: "0.16",
    };
    expect(screen.getByText(fill(B.sweet.intro, values))).toBeInTheDocument();
    expect(screen.getByText(fill(B.sweet.now, values))).toBeInTheDocument();
    expect(screen.getByText(fill(B.sweet.carnot, values))).toBeInTheDocument();
  });

  it("holds the chart back until asked, then draws the model beside the measurement", async () => {
    renderWithProviders(<BirdPage />);
    await ready();
    expect(screen.queryByText(B.chart.dips_hint)).not.toBeInTheDocument();
    act(() => showAnswer());
    expect(screen.getByText(B.chart.dips_hint)).toBeInTheDocument();
    expect(screen.getByText(fill(B.chart.measured, { air: "22.5" }))).toBeInTheDocument();
  });

  it("stands still in saturated air, and that lets the held chart out", async () => {
    renderWithProviders(<BirdPage />);
    await ready();
    setSlider(P.humidity, "100");
    await waitFor(() => expect(sliderText(P.humidity)).toContain("100"));
    expect(screen.getByText(fill(P.still, { wet: "22.5", column: "0.0", tip: "7.4" }))).toBeInTheDocument();
    expect(screen.getByText(B.chart.dips_hint)).toBeInTheDocument();
    expect(screen.getByRole("img", { name: /stands still/ })).toBeInTheDocument();
  });

  it("dips faster in warm air: 15.3 times a minute at 35 °C and 50 %", async () => {
    renderWithProviders(<BirdPage />);
    await ready();
    setSlider(P.air, "35");
    const warm = figures({ air_c: 35, humidity_pct: 50 });
    expect(fmt(warm.dips_per_min, 1)).toBe("15.3");
    expect(
      await screen.findByText(
        fill(P.works, { interval: fmt(warm.interval_s ?? 0, 1), dips: fmt(warm.dips_per_min, 1) }),
      ),
    ).toBeInTheDocument();
  });

  it("sets up the humid room of the measured interval for its check case", async () => {
    renderWithProviders(<BirdPage />);
    await ready();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[5]));
    expect(await screen.findByText(fill(P.works, { interval: "13.9", dips: "4.3" }))).toBeInTheDocument();
    expect(sliderText(P.humidity)).toContain("65");
  });
});

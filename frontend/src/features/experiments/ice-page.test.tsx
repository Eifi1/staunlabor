/**
 * When does the ice hold? against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): a lake just frozen over with its chart
 * held back, the chart with the SLRG's lines when asked, snow on the ice, and
 * the check cases' "Set it up". No load the ice carries anywhere: the page
 * states none.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { fireEvent, screen, within } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, showAnswer } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { IcePage } from "./ice-page";
import { useTried } from "./tried";

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

const I = E.ice;
const fill = (text: string, values: Record<string, string>) =>
  Object.entries(values).reduce((out, [key, value]) => out.replace(`{{${key}}}`, value), text);
const view = (day: string, thickness: string, top: string, air = "−10") =>
  fill(I.play.view, { day, thickness, top, air });
const frozen = () => screen.findByRole("img", { name: view("0.0", "0.0", "0.0") });
const choose = (group: string, option: string) =>
  fireEvent.click(within(screen.getByRole("radiogroup", { name: group })).getByRole("radio", { name: option }));

const setUp = async (index: number) => {
  const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
  expect(buttons).toHaveLength(5);
  fireEvent.click(buttons[index]);
};

describe("when the ice holds", () => {
  it("shows a lake just frozen over at −10 °C, its chart held, every equation explained", async () => {
    renderWithProviders(<IcePage />);
    expect(await frozen()).toBeInTheDocument();
    expect(screen.getByText(I.play.ready)).toBeInTheDocument();
    // The chart against Stefan's √t waits until the frost is over or the reader asks.
    expect(screen.queryByText(I.chart.stefan)).not.toBeInTheDocument();
    expect(screen.getByText(E.frame.held)).toBeInTheDocument();
    // Six on the page, five check cases.
    expect(legends()).toHaveLength(11);
    // The SLRG's advice and the authorities' word, not a load.
    expect(screen.getByText(I.model.guide)).toBeInTheDocument();
  });

  it("shows the frost's chart against Stefan's √t and the rule of thumb when asked", async () => {
    renderWithProviders(<IcePage />);
    await frozen();
    showAnswer();
    expect(await screen.findByText(I.chart.stefan)).toBeInTheDocument();
  });

  it("puts snow on the ice and names the ice's top under it; a colder frost leaves the view at naught", async () => {
    renderWithProviders(<IcePage />);
    await frozen();
    choose(I.play.snow, I.play.snows.some);
    expect(await screen.findByText(fill(I.play.top_snow_at, { top: "0.0" }))).toBeInTheDocument();
    setSlider(I.play.air, -20);
    expect(await screen.findByRole("img", { name: view("0.0", "0.0", "0.0", "−20") })).toBeInTheDocument();
  });

  it("sets the snow case up: after the week 6.8 cm under the snow, its top at −1.0 °C, the chart out", async () => {
    renderWithProviders(<IcePage />);
    await frozen();
    await setUp(4);
    expect(await screen.findByRole("img", { name: view("7.0", "6.8", "−1.0") })).toBeInTheDocument();
    expect(screen.getByText(fill(I.play.running, { day: "7.0", thickness: "6.8" }))).toBeInTheDocument();
    expect(screen.getByText(I.chart.stefan)).toBeInTheDocument();
  });

  it("sets the air's case up: 14.8 cm after the week at the air's lowest heat transfer", async () => {
    renderWithProviders(<IcePage />);
    await frozen();
    await setUp(3);
    expect(await screen.findByRole("img", { name: view("7.0", "14.8", "−4.0") })).toBeInTheDocument();
    expect(screen.getByText(fill(I.play.running, { day: "7.0", thickness: "14.8" }))).toBeInTheDocument();
  });
});

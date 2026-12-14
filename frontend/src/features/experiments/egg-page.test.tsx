/**
 * The breakfast egg's page against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the egg in Zürich's water with the
 * minutes held back, the Jungfraujoch's cooler water and longer time, a size
 * and a start of its own, and the check cases' "Set it up".
 */
import { beforeEach, describe, expect, it } from "vitest";
import { fireEvent, screen, within } from "@testing-library/react";
import { E, legends, mockExperiments, showAnswer, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { EggPage } from "./egg-page";
import { useTried } from "./tried";

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

const G = E.egg;
const fill = (text: string, values: Record<string, string>) =>
  Object.entries(values).reduce((out, [key, value]) => out.replace(`{{${key}}}`, value), text);
const view = (time: string, centre: string, edge: string, water: string) =>
  fill(G.play.view, { time, centre, edge, water });
const inWater = () => screen.findByRole("img", { name: view("0.0", "4.0", "4.0", "98.6") });
const choose = (group: string, option: string) =>
  fireEvent.click(within(screen.getByRole("radiogroup", { name: group })).getByRole("radio", { name: option }));

const setUp = async (index: number) => {
  const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
  expect(buttons).toHaveLength(6);
  fireEvent.click(buttons[index]);
};

describe("the breakfast egg", () => {
  it("puts an M egg from the fridge into Zürich's water at 98.6 °C, the minutes held, every equation explained", async () => {
    renderWithProviders(<EggPage />);
    expect(await inWater()).toBeInTheDocument();
    expect(screen.getByText(G.play.ready)).toBeInTheDocument();
    // The minutes to the wish wait until the egg is done or the reader asks.
    expect(screen.queryByText(G.figures.wish_soft)).not.toBeInTheDocument();
    expect(screen.getByText(E.frame.held)).toBeInTheDocument();
    // Six in the model, six check cases.
    expect(legends()).toHaveLength(12);
  });

  it("says 5.1 minutes for a soft egg in Zürich when asked, and 6.5 on the Jungfraujoch at 88.5 °C", async () => {
    renderWithProviders(<EggPage />);
    await inWater();
    showAnswer();
    expect(await screen.findByText(G.figures.wish_soft)).toBeInTheDocument();
    expect(screen.getAllByText(/^5\.1/).length).toBeGreaterThan(0);
    choose(G.play.place, G.places.jungfraujoch);
    expect(await screen.findByRole("img", { name: view("0.0", "4.0", "4.0", "88.5") })).toBeInTheDocument();
    expect(screen.getAllByText(/^6\.5/).length).toBeGreaterThan(0);
    choose(G.play.wish, G.play.wishes.hard);
    expect(await screen.findByText(G.figures.wish_hard)).toBeInTheDocument();
    expect(screen.getAllByText(/^14\.9/).length).toBeGreaterThan(0);
  });

  it("boils a small egg from the kitchen table sooner, and opens a height of the reader's own", async () => {
    renderWithProviders(<EggPage />);
    await inWater();
    choose(G.play.size, fill(G.play.size_of, { size: "S", mass: "48" }));
    choose(G.play.start, G.play.starts.room);
    expect(await screen.findByRole("img", { name: view("0.0", "20.0", "20.0", "98.6") })).toBeInTheDocument();
    expect(screen.getByText(fill(G.play.caption, { mass: "48", diameter: "4.45", water: "98.6" }))).toBeInTheDocument();
    choose(G.play.place, G.places.free);
    expect(screen.getAllByRole("slider", { name: G.change.altitude })).toHaveLength(2);
  });

  it("sets the centre case up: ten minutes in water at sea level, the centre at 57.5 °C", async () => {
    renderWithProviders(<EggPage />);
    await inWater();
    await setUp(1);
    expect(await screen.findByRole("img", { name: view("10.0", "57.5", "83.6", "100.0") })).toBeInTheDocument();
    expect(screen.getByText(fill(G.play.running, { time: "10.0" }))).toBeInTheDocument();
  });

  it("sets the hard egg up with the clock past its time: done at 12.4 minutes, the answer out", async () => {
    renderWithProviders(<EggPage />);
    await inWater();
    await setUp(5);
    expect(await screen.findByText(fill(G.play.done_hard, { time: "12.4" }))).toBeInTheDocument();
    expect(screen.getByText(G.figures.wish_hard)).toBeInTheDocument();
    expect(screen.getByRole("img", { name: view("12.4", "70.0", "88.5", "100.0") })).toBeInTheDocument();
  });

  it("sets the NOAA case up at 3048 m, a height of its own, the water at 89.9 °C", async () => {
    renderWithProviders(<EggPage />);
    await inWater();
    await setUp(4);
    expect(await screen.findByRole("img", { name: view("0.0", "4.0", "4.0", "89.9") })).toBeInTheDocument();
    expect(sliderText(G.change.mass)).toMatch(/^57/);
  });
});

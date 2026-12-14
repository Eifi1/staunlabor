/**
 * The warm front's page against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the weather's channel with the speed
 * held back, a minute after the gate went up with its cloud, a dew point too
 * low for one, the tank's scale, and the check cases' "Set it up".
 */
import { beforeEach, describe, expect, it } from "vitest";
import { fireEvent, screen, within } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, showAnswer, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { FrontPage, FrontPreview } from "./front-page";
import { useTried } from "./tried";

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

const F = E.front;
const fill = (text: string, values: Record<string, string>) =>
  Object.entries(values).reduce((out, [key, value]) => out.replace(`{{${key}}}`, value), text);
const view = (time: string, distance: string) => fill(F.play.view, { time, distance, cold: "12.0", warm: "20.0" });
const shut = () => screen.findByRole("img", { name: view("0.0 s", "0 m") });
const choose = (group: string, option: string) =>
  fireEvent.click(within(screen.getByRole("radiogroup", { name: group })).getByRole("radio", { name: option }));

const setUp = async (index: number) => {
  const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
  expect(buttons).toHaveLength(5);
  fireEvent.click(buttons[index]);
};

describe("the warm front", () => {
  it("puts cold air of 12 °C beside warm air of 20 °C behind a gate, the speed held, every equation explained", async () => {
    renderWithProviders(<FrontPage />);
    expect(await shut()).toBeInTheDocument();
    expect(screen.getByText(F.play.ready)).toBeInTheDocument();
    // The fronts' speed waits until they reach the walls or the reader asks.
    expect(screen.queryByText(F.figures.speed)).not.toBeInTheDocument();
    expect(screen.getByText(E.frame.held)).toBeInTheDocument();
    // Six in the model, five check cases.
    expect(legends()).toHaveLength(11);
  });

  it("sets the minute case up: each front 699 m from the gate, the lifted air above its cloud base", async () => {
    renderWithProviders(<FrontPage />);
    await shut();
    await setUp(1);
    expect(await screen.findByRole("img", { name: view("1.0 min", "699 m") })).toBeInTheDocument();
    expect(screen.getByText(fill(F.play.running, { time: "1.0 min", distance: "699 m" }))).toBeInTheDocument();
    expect(screen.getByText(fill(F.play.cloud_yes, { lift: "1,000 m", base: "627 m" }))).toBeInTheDocument();
  });

  it("makes no cloud with a dew point of 12 °C: the base at 1003 m, above the cold air's 1000 m", async () => {
    renderWithProviders(<FrontPage />);
    await shut();
    await setUp(1);
    setSlider(F.play.dew, 12);
    expect(await screen.findByText(fill(F.play.cloud_no, { lift: "1,000 m", base: "1,003 m" }))).toBeInTheDocument();
  });

  it("says 11.65 m/s when asked, and lets the same front creep at 0.18 m/s in a tank of 50 cm", async () => {
    renderWithProviders(<FrontPage />);
    await shut();
    showAnswer();
    expect(await screen.findByText(F.figures.speed)).toBeInTheDocument();
    expect(screen.getAllByText(/^11\.65/).length).toBeGreaterThan(0);
    choose(F.play.scale, F.play.scales.tank);
    expect(
      await screen.findByText(fill(F.play.caption, { depth: "50 cm", cold: "12.0", warm: "20.0" })),
    ).toBeInTheDocument();
    expect(screen.getAllByText(/^0\.18/).length).toBeGreaterThan(0);
  });

  it("sets Lawrence's parcel up: air of 15 °C, its dew point 11.6 °C, the cloud base at 429 m", async () => {
    renderWithProviders(<FrontPage />);
    await shut();
    await setUp(4);
    expect(sliderText(F.play.dew)).toMatch(/^11\.6/);
    expect(sliderText(F.change.warm)).toMatch(/^15/);
    expect(screen.getAllByText(/^429$/).length).toBeGreaterThan(0);
  });

  it("draws the tank in its preview", async () => {
    renderWithProviders(<FrontPreview paused />);
    expect(await shut()).toBeInTheDocument();
  });
});

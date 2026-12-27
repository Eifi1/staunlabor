/**
 * The cooling tower's page against the engine's defaults (`src/test/experiments.ts`): the drawing, the chart, every equation
 * explained; the perfect machine and the warmer cooling water with the buttons' ends; the plants; the river; the check cases'
 * "Set it up"; and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { CoolingtowerPage, CoolingtowerPreview } from "./coolingtower-page";
import { useTried } from "./tried";

const F = E.coolingtower;
const S = F.play.status;
const NBSP = "\u00a0";
/** A status line with its values, hard spaces between number and unit. */
const line = (where: string, machine: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), `${where} ${machine}`);
const mw = (value: string) => `${value}${NBSP}MW`;
const says = (text: string) =>
  waitFor(() => expect(screen.getAllByRole("status").map((element) => element.textContent)).toContain(text));
const tower = () => screen.findByRole("img", { name: F.view_flow.tower });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
/** No plant is chosen once a slider has moved, so the kit makes the plants buttons that are pressed or not. */
const plant = (name: string) => screen.getByRole("button", { name });
const choose = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));

const START = { heat: mw("3,000"), power: mw("1,007"), waste: mw("1,993"), least: mw("1,601") };

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

describe("two thirds for the cooling tower", () => {
  it("draws the flows and the chart, every equation explained", async () => {
    renderWithProviders(<CoolingtowerPage />);
    expect(await tower()).toBeInTheDocument();
    expect(screen.getByRole("img", { name: F.view_chart })).toBeInTheDocument();
    // Three in the model, two in how it is computed, one in the trick, five check cases.
    expect(legends()).toHaveLength(11);
    await says(line(S.tower, S.real, START));
    expect(plant(F.play.plant_nuclear)).toHaveAttribute("aria-pressed", "true");
  });

  it("still gives more than half away as a perfect machine", async () => {
    renderWithProviders(<CoolingtowerPage />);
    await tower();
    press(F.play.perfect);
    await says(line(S.tower, S.perfect, { heat: mw("3,000"), power: mw("1,399"), waste: mw("1,601") }));
    expect(screen.getByRole("button", { name: F.play.perfect })).toBeDisabled();
  });

  it("makes less electricity with warmer cooling water, until the slider ends", async () => {
    renderWithProviders(<CoolingtowerPage />);
    await tower();
    press(F.play.warmer);
    await says(line(S.tower, S.real, { heat: mw("3,000"), power: mw("968"), waste: mw("2,032"), least: mw("1,655") }));
    setSlider(F.play.cold, 95);
    expect(screen.getByRole("button", { name: F.play.warmer })).toBeDisabled();
  });

  it("changes the plant", async () => {
    renderWithProviders(<CoolingtowerPage />);
    await tower();
    press(F.play.plant_coal);
    const coal = { heat: mw("3,000"), power: mw("1,082"), waste: mw("1,918"), least: mw("1,067") };
    await says(line(S.tower, S.real, coal));
    press(F.play.plant_geothermal);
    const steam = { heat: mw("3,000"), power: mw("478"), waste: mw("2,522"), least: mw("2,025") };
    await says(line(S.tower, S.real, steam));
  });

  it("warms the river, the more the less water it has", async () => {
    renderWithProviders(<CoolingtowerPage />);
    await tower();
    expect(screen.queryByRole("slider", { name: F.play.river })).not.toBeInTheDocument();
    choose(F.play.cooling_river);
    await says(line(S.river, S.real, { ...START, warmer: `0.84${NBSP}°C` }));
    expect(screen.getByRole("img", { name: F.view_flow.river })).toBeInTheDocument();
    setSlider(F.play.river, 265);
    await says(line(S.river, S.real, { ...START, warmer: `1.80${NBSP}°C` }));
  });

  it("sets up the check cases", async () => {
    renderWithProviders(<CoolingtowerPage />);
    await tower();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(5);
    act(() => fireEvent.click(buttons[1]));
    const beznau = { heat: mw("2,260"), power: mw("730"), waste: mw("1,530"), least: mw("1,206") };
    await says(line(S.river, S.real, { ...beznau, warmer: `9.15${NBSP}°C` }));
    act(() => fireEvent.click(buttons[4]));
    await says(line(S.tower, S.perfect, { heat: mw("3,000"), power: mw("1,500"), waste: mw("1,500") }));
  });

  it("previews the flows, no controls", async () => {
    renderWithProviders(<CoolingtowerPreview paused />);
    expect(await tower()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

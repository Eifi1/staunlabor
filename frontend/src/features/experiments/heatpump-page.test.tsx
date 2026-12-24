/**
 * The heat pump's page against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the views and every equation explained;
 * the frosty day at the start; radiators that ask for more electricity; the
 * fridge that leaves its kilowatt-hour in the kitchen, and the way back to the
 * house; the sliders' ends; the check cases' "Set it up"; and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { formatNumber } from "@/shared/lib/format";
import { HeatpumpPage, HeatpumpPreview } from "./heatpump-page";
import { useTried } from "./tried";

const H = E.heatpump;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const status = () => screen.getAllByRole("status").map((element) => element.textContent);
const told = (place: "house" | "fridge", cold: number, drawn: string, heat: string) =>
  fill(H.play[place].status, { cold: formatNumber(cold, 0, "en"), drawn, heat });
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const scene = () => screen.findByRole("img", { name: H.view_scene });

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

describe("the heat pump", () => {
  it("draws the views, every equation explained, 2.79 kWh into the house on a frosty day", async () => {
    renderWithProviders(<HeatpumpPage />);
    await scene();
    for (const name of [H.view_chart, H.view_trick]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Four in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    expect(status()).toContain(told("house", -7, "1.79", "2.79"));
    expect(screen.getByText(fill(H.scene.house.back, { n: "2.79" }))).toBeInTheDocument();
    expect(screen.getByText(fill(H.trick.floor, { n: "3.6" }))).toBeInTheDocument();
    expect(screen.getByText(fill(H.trick.radiators, { n: "5.0" }))).toBeInTheDocument();
  });

  it("asks for more electricity with radiators, and never gives less than it takes at the sliders' ends", async () => {
    renderWithProviders(<HeatpumpPage />);
    await scene();
    setSlider(H.play.house.warm, 55);
    await waitFor(() => expect(status()).toContain(told("house", -7, "1.01", "2.01")));
    setSlider(H.play.house.warm, 65);
    setSlider(H.play.house.cold, -20);
    setSlider(H.play.share, 30);
    await waitFor(() => expect(status()).toContain(told("house", -20, "0.19", "1.19")));
    setSlider(H.play.house.warm, 30);
    setSlider(H.play.house.cold, 15);
    setSlider(H.play.share, 100);
    await waitFor(() => expect(status()).toContain(told("house", 15, "19.21", "20.21")));
  });

  it("leaves the fridge's kilowatt-hour in the kitchen, and goes back to the frosty house", async () => {
    renderWithProviders(<HeatpumpPage />);
    await scene();
    pick(H.play.fridge.name);
    await waitFor(() => expect(status()).toContain(told("fridge", 4, "2.78", "3.78")));
    expect(screen.getByText(fill(H.scene.fridge.back, { n: "2.78" }))).toBeInTheDocument();
    expect(screen.getByText(H.play.fridge.gain_tile)).toBeInTheDocument();
    pick(H.play.house.name);
    await waitFor(() => expect(status()).toContain(told("house", -7, "1.79", "2.79")));
  });

  it("sets up the check cases", async () => {
    renderWithProviders(<HeatpumpPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[2]));
    await waitFor(() => expect(status()).toContain(told("house", 7, "1.60", "2.60")));
    act(() => fireEvent.click(buttons[5]));
    await waitFor(() => expect(status()).toContain(told("fridge", 4, "8.94", "9.94")));
    expect(sliderText(H.play.share)).toMatch(/^100/);
  });

  it("previews the house, no controls", async () => {
    renderWithProviders(<HeatpumpPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

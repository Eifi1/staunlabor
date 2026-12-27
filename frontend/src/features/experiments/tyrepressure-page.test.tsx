/**
 * The tyre patch's page against the engine's defaults (`src/test/experiments.ts`): the four drawings, every equation
 * explained; the pressure halved and the car loaded, with the buttons' ends; the bicycle and back; the check cases'
 * "Set it up"; and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { useTried } from "./tried";
import { TyrepressurePage, TyrepressurePreview } from "./tyrepressure-page";

const F = E.tyrepressure;
const S = F.play.status;
const NBSP = "\u00a0";
/** A status line with its values, hard spaces between number and unit. */
const line = (text: string, area: string, cards: string, bar: string) =>
  text.replace("{{area}}", `${area}${NBSP}cm²`).replace("{{cards}}", cards).replace("{{bar}}", `${bar}${NBSP}bar`);
const says = (text: string) =>
  waitFor(() => expect(screen.getAllByRole("status").map((element) => element.textContent)).toContain(text));
const car = () => screen.findByRole("img", { name: F.view_under.car });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

describe("a car on four postcards", () => {
  it("draws the car from below, one patch, the squares and the chart, every equation explained", async () => {
    renderWithProviders(<TyrepressurePage />);
    expect(await car()).toBeInTheDocument();
    for (const name of [F.view_patch, F.view_squares, F.view_chart])
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Two in the model, two in how it is computed, five check cases.
    expect(legends()).toHaveLength(9);
    // Four under the car and one drawn large.
    expect(screen.getAllByTestId("patch")).toHaveLength(5);
    await says(line(S.car, "149", "0.96", "2.3"));
  });

  it("doubles the patch at half the pressure, until the slider ends", async () => {
    renderWithProviders(<TyrepressurePage />);
    await car();
    press(F.play.halve);
    await says(line(S.car, "298", "1.92", "1.15"));
    setSlider(F.play.bar, "3");
    await says(line(S.car, "114", "0.74", "3.0"));
    press(F.play.halve);
    await says(line(S.car, "229", "1.47", "1.5"));
    expect(screen.getByRole("button", { name: F.play.halve })).toBeDisabled();
  });

  it("makes the patch larger under a load and leaves the pressure as it is", async () => {
    renderWithProviders(<TyrepressurePage />);
    await car();
    press(F.play.more);
    await says(line(S.car, "187", "1.20", "2.3"));
    press(F.play.more);
    expect(screen.getByRole("button", { name: F.play.more })).toBeDisabled();
  });

  it("changes to the bicycle and back", async () => {
    renderWithProviders(<TyrepressurePage />);
    await car();
    act(() => fireEvent.click(screen.getByRole("radio", { name: F.play.kind_bike })));
    await says(line(S.bike, "6.95", "0.04", "6.0"));
    expect(screen.getByRole("img", { name: F.view_under.bike })).toBeInTheDocument();
    expect(screen.getByRole("slider", { name: F.play.mass_bike })).toBeInTheDocument();
    expect(screen.getAllByTestId("patch")).toHaveLength(3);
    act(() => fireEvent.click(screen.getByRole("radio", { name: F.play.kind_car })));
    await says(line(S.car, "149", "0.96", "2.3"));
  });

  it("sets up the check cases", async () => {
    renderWithProviders(<TyrepressurePage />);
    await car();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(5);
    act(() => fireEvent.click(buttons[0]));
    await says(line(S.bike, "6.45", "0.04", "6.9"));
    act(() => fireEvent.click(buttons[4]));
    await says(line(S.car, "155", "1.00", "2.3"));
  });

  it("previews the car from below, no controls", async () => {
    renderWithProviders(<TyrepressurePreview paused />);
    expect(await car()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

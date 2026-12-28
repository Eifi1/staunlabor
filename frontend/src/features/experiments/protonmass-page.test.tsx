/**
 * The page on where mass comes from, against the engine's defaults (`src/test/experiments.ts`): the scales and the chart, every
 * equation explained; a person taken apart step by step and put together again; gold, and a small mass in grams; the check cases'
 * "Set it up"; and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { ProtonmassPage, ProtonmassPreview } from "./protonmass-page";
import { useTried } from "./tried";

const F = E.protonmass;
const S = F.play.status;
const NBSP = "\u00a0";
/** A status line with its values. */
const line = (text: string, values: Record<string, string>) =>
  Object.entries(values).reduce((said, [key, value]) => said.replaceAll(`{{${key}}}`, value), text);
const says = (text: string) =>
  waitFor(() => expect(screen.getAllByRole("status").map((element) => element.textContent)).toContain(text));
const scales = () => screen.findByRole("img", { name: F.view_scales });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const reading = () => screen.getByTestId("reading").textContent;
const height = () => Number(screen.getByTestId("mass").getAttribute("height"));

const PERSON = { mass: `70.0${NBSP}kg`, gained: `537${NBSP}g`, missing: `69.2${NBSP}kg`, share: "98.9" };

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

describe("mass that is not in the parts", () => {
  it("draws the scales and the chart, every equation explained", async () => {
    renderWithProviders(<ProtonmassPage />);
    expect(await scales()).toBeInTheDocument();
    expect(screen.getByRole("img", { name: F.view_parts })).toBeInTheDocument();
    // Two in the model, two in how it is computed, one in the trick, six check cases.
    expect(legends()).toHaveLength(11);
    await says(line(S.whole, PERSON));
    expect(reading()).toBe(`70.0${NBSP}kg`);
    expect(screen.getByTestId("whole")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: F.play.together })).toBeDisabled();
  });

  it("takes a person apart: a little heavier as nucleons, a hundredth as quarks", async () => {
    renderWithProviders(<ProtonmassPage />);
    await scales();
    press(F.play.apart);
    await says(line(S.atoms, { ...PERSON, now: `70.0${NBSP}kg` }));
    expect(screen.getAllByTestId("ball")).toHaveLength(12);
    press(F.play.apart);
    await says(line(S.nucleons, { ...PERSON, now: `70.5${NBSP}kg` }));
    // Twelve nucleons, seven of them protons with an electron each.
    expect(screen.getAllByTestId("ball")).toHaveLength(19);
    expect(height()).toBeGreaterThan(160);
    press(F.play.apart);
    await says(line(S.quarks, { ...PERSON, now: `785${NBSP}g` }));
    expect(screen.getAllByTestId("ball")).toHaveLength(43);
    expect(height() / 160).toBeCloseTo(0.01121, 5);
    expect(screen.getByRole("button", { name: F.play.apart })).toBeDisabled();
    press(F.play.together);
    await says(line(S.whole, PERSON));
  });

  it("weighs half a kilogram of gold in grams", async () => {
    renderWithProviders(<ProtonmassPage />);
    await scales();
    act(() => fireEvent.click(screen.getByRole("radio", { name: F.play.things.gold })));
    setSlider(F.play.mass, 0.5);
    act(() => fireEvent.click(screen.getByRole("radio", { name: F.play.stages.quarks })));
    await waitFor(() => expect(reading()).toBe(`5.8${NBSP}g`));
  });

  it("sets up the check cases that have something to set", async () => {
    renderWithProviders(<ProtonmassPage />);
    await scales();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(3);
    act(() => fireEvent.click(buttons[0]));
    await says(line(S.quarks, { ...PERSON, now: `785${NBSP}g` }));
    act(() => fireEvent.click(buttons[1]));
    await waitFor(() => expect(reading()).toBe(`1.01${NBSP}kg`));
  });

  it("previews the scales, no controls", async () => {
    renderWithProviders(<ProtonmassPreview paused />);
    expect(await scales()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

/**
 * The standby page against the engine's defaults (`src/test/experiments.ts`): the year, the chart, every equation explained; one
 * watt and eight hours unplugged with the buttons' ends; nothing on standby; the first day; the check cases' "Set it up"; and the
 * preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { StandbypowerPage, StandbypowerPreview } from "./standbypower-page";
import { useTried } from "./tried";

const F = E.standbypower;
const S = F.play.status;
const NBSP = "\u00a0";
/** A status line with its values. */
const line = (text: string, values: Record<string, string>) =>
  Object.entries(values).reduce((said, [key, value]) => said.replaceAll(`{{${key}}}`, value), text);
const says = (text: string) =>
  waitFor(() => expect(screen.getAllByRole("status").map((element) => element.textContent)).toContain(text));
const year = () => screen.findByRole("img", { name: F.view_year });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const width = (bar: string) => Number(screen.getByTestId(bar).getAttribute("width"));

const START = { day: "365", standby: `87.6${NBSP}kWh`, water: `2.6${NBSP}L` };

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

describe("the light that never goes out", () => {
  it("draws the year and the chart, every equation explained", async () => {
    renderWithProviders(<StandbypowerPage />);
    expect(await year()).toBeInTheDocument();
    expect(screen.getByRole("img", { name: F.view_chart })).toBeInTheDocument();
    // Two in the model, two in how it is computed, one in the trick, six check cases.
    expect(legends()).toHaveLength(11);
    await says(line(S.some, START));
    expect(screen.getAllByTestId("light")).toHaveLength(10);
    // The shower's is the longest bar and fills its row; the others are on the same scale.
    expect(width("shower")).toBeCloseTo(270, 6);
    expect(width("standby") / width("shower")).toBeCloseTo(87.6 / 515.4165, 6);
  });

  it("shows a single watt", async () => {
    renderWithProviders(<StandbypowerPage />);
    await year();
    press(F.play.single);
    await says(line(S.some, { day: "365", standby: `8.76${NBSP}kWh`, water: `258${NBSP}mL` }));
    expect(screen.getAllByTestId("light")).toHaveLength(1);
    expect(screen.getByRole("button", { name: F.play.single })).toBeDisabled();
  });

  it("uses a third less when unplugged for eight hours", async () => {
    renderWithProviders(<StandbypowerPage />);
    await year();
    press(F.play.unplug);
    await says(line(S.some, { day: "365", standby: `58.4${NBSP}kWh`, water: `1.7${NBSP}L` }));
    expect(screen.getByRole("button", { name: F.play.unplug })).toBeDisabled();
  });

  it("needs nothing when nothing is waiting", async () => {
    renderWithProviders(<StandbypowerPage />);
    await year();
    setSlider(F.play.devices, 0);
    await says(line(S.none, { day: "365" }));
    expect(screen.queryByTestId("light")).not.toBeInTheDocument();
    expect(width("standby")).toBe(0);
  });

  it("starts the year with small bars", async () => {
    renderWithProviders(<StandbypowerPage />);
    await year();
    setSlider(F.play.days, 1);
    await says(line(S.some, { ...START, day: "1", standby: `240${NBSP}Wh` }));
    expect(width("shower")).toBeCloseTo(270 / 365, 6);
  });

  it("sets up the check cases", async () => {
    renderWithProviders(<StandbypowerPage />);
    await year();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[2]));
    await says(line(S.some, { day: "365", standby: `981${NBSP}kWh`, water: `29${NBSP}L` }));
    // 112 W over 44 devices, not the 2.5 W that would make 110.
    // `getByText` turns the page's hard spaces into plain ones, not the words it is given.
    const row = line(F.scene.standby, { devices: "44", power: "2.55" }).replaceAll(NBSP, " ");
    expect(screen.getByText(row)).toBeInTheDocument();
    act(() => fireEvent.click(buttons[3]));
    await says(line(S.some, { ...START, day: "1", standby: `240${NBSP}Wh` }));
  });

  it("previews the year, no controls", async () => {
    renderWithProviders(<StandbypowerPreview paused />);
    expect(await year()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

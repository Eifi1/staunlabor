/**
 * The page on the string of lights with a gap against the engine's defaults (`src/test/experiments.ts`): the three strings, the
 * chart, every equation explained; a lamp more and all replaced with the buttons; a bridge as resistive as a lamp; too much
 * voltage for the rule; a shorter string; the check cases' "Set it up"; and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { LightstringPage, LightstringPreview } from "./lightstring-page";
import { useTried } from "./tried";

const L = E.lightstring;
const S = L.play.status;
/** A status line with its values. */
const line = (text: string, values: Record<string, string>) =>
  Object.entries(values).reduce((said, [key, value]) => said.replaceAll(`{{${key}}}`, value), text);
const says = (text: string) =>
  waitFor(() => expect(screen.getAllByRole("status").map((element) => element.textContent)).toContain(text));
const strings = () => screen.findByRole("img", { name: L.view_strings });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const count = (way: string, state: string) => within(screen.getByTestId(way)).queryAllByTestId(state).length;

const START = { lamps: "20", left: "19", own: "11.50", volts: "12.11", light: "1.19" };

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

describe("the string of lights with a gap", () => {
  it("draws the three strings and the chart, every equation explained", async () => {
    renderWithProviders(<LightstringPage />);
    expect(await strings()).toBeInTheDocument();
    expect(screen.getByRole("img", { name: L.view_chart })).toBeInTheDocument();
    // Three in the model, two in how it is computed, two in the trick, six check cases.
    expect(legends()).toHaveLength(13);
    await says(line(S.more, START));
    expect([count("plain", "dark"), count("plain", "gone"), count("plain", "lit")]).toEqual([19, 1, 0]);
    expect([count("bridged", "lit"), count("bridged", "gone"), count("bridged", "bridge")]).toEqual([19, 1, 1]);
    expect([count("parallel", "lit"), count("parallel", "gone")]).toEqual([19, 1]);
    expect(screen.getByTestId("setting")).toBeInTheDocument();
  });

  it("lights every lamp once all are replaced", async () => {
    renderWithProviders(<LightstringPage />);
    await strings();
    press(L.play.replace);
    await says(line(S.whole, START));
    for (const way of ["plain", "bridged", "parallel"]) expect(count(way, "lit")).toBe(20);
    expect(screen.getByRole("button", { name: L.play.replace })).toBeDisabled();
  });

  it("goes beyond the rule with a fourth lamp burnt out", async () => {
    renderWithProviders(<LightstringPage />);
    await strings();
    for (let i = 0; i < 3; i++) press(L.play.burn);
    await says(line(S.rough, { ...START, left: "16", volts: "14.38", light: "2.14" }));
    expect(count("bridged", "gone")).toBe(4);
    expect(screen.queryByTestId("setting")).not.toBeInTheDocument();
  });

  it("leaves the others as they were with a bridge like a lamp", async () => {
    renderWithProviders(<LightstringPage />);
    await strings();
    setSlider(L.play.bridge, 100);
    await says(line(S.same, START));
  });

  it("takes no more burnt-out lamps than half of a shorter string", async () => {
    renderWithProviders(<LightstringPage />);
    await strings();
    setSlider(L.play.failed, 10);
    expect(screen.getByRole("button", { name: L.play.burn })).toBeDisabled();
    setSlider(L.play.lamps, 4);
    await waitFor(() => expect(count("plain", "gone")).toBe(2));
    expect(count("bridged", "lit")).toBe(2);
  });

  it("sets up the check cases", async () => {
    renderWithProviders(<LightstringPage />);
    await strings();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    await says(line(S.whole, { lamps: "4", own: "3.00" }));
    act(() => fireEvent.click(buttons[3]));
    await says(line(S.more, { left: "10", own: "19.17", volts: "23.00", light: "1.86" }));
  });

  it("previews the strings, no controls", async () => {
    renderWithProviders(<LightstringPreview paused />);
    expect(await strings()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

/**
 * The weighing wire's page against the engine's defaults (`src/test/experiments.ts`): the three drawings,
 * every equation explained; 25 kg for nobody until the bridge is balanced; the visitor's 75 kg; ten degrees
 * to one gauge and to four; the bridge's own small fault; the check cases' "Set it up"; and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { StraingaugePage, StraingaugePreview } from "./straingauge-page";
import { useTried } from "./tried";

const T = E.straingauge;
const S = T.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const says = (text: string) =>
  waitFor(() => expect(screen.getAllByRole("status").map((element) => element.textContent)).toContain(text));
const bar = () => screen.findByRole("img", { name: T.view_bar });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

describe("weighed by a wire", () => {
  it("draws the bar, the bridge and the trick, every equation explained, 25 kg shown for nobody", async () => {
    renderWithProviders(<StraingaugePage />);
    expect(await bar()).toBeInTheDocument();
    expect(screen.getByRole("img", { name: T.view_bridge })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: T.view_trick })).toBeInTheDocument();
    // Four in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    await says(fill(S.empty_off, { shown: "25.0" }));
    expect(screen.getByTestId("shown")).toHaveTextContent("25.0 kg");
    expect(screen.getAllByTestId("gauge")).toHaveLength(4);
  });

  it("shows zero once it is balanced, by the button or by the slider, and then 75 kg", async () => {
    renderWithProviders(<StraingaugePage />);
    await bar();
    press(T.play.zero);
    await says(S.empty_zero);
    expect(screen.getByTestId("shown")).toHaveTextContent(/^0\.0 kg$/);
    expect(sliderText(T.play.trim)).toMatch(/^1\.00/);
    setSlider(T.play.trim, "0");
    await says(fill(S.empty_off, { shown: "25.0" }));
    setSlider(T.play.trim, "1");
    await says(S.empty_zero);
    press(T.play.step_on);
    await says(fill(S.right, { mass: "75.0", strain: "376", mv: "3.76", shown: "75.0" }));
    press(T.play.step_off);
    await says(S.empty_zero);
  });

  it("adds what it showed empty to whoever steps on", async () => {
    renderWithProviders(<StraingaugePage />);
    await bar();
    press(T.play.step_on);
    await says(fill(S.offset, { mass: "75.0", shown: "100.0", empty: "25.0" }));
  });

  it("takes ten degrees for 24.6 kg with one gauge and for nothing with four", async () => {
    renderWithProviders(<StraingaugePage />);
    await bar();
    press(T.play.zero);
    setSlider(T.play.temp, "30");
    await says(S.empty_zero);
    pick("1");
    await says(fill(S.empty_off, { shown: "24.6" }));
    expect(screen.getAllByTestId("gauge")).toHaveLength(1);
    pick("2");
    await says(S.empty_zero);
  });

  it("falls a little short with one gauge under the most weight", async () => {
    renderWithProviders(<StraingaugePage />);
    await bar();
    press(T.play.zero);
    pick("1");
    setSlider(T.play.mass, "200");
    await says(fill(S.curve, { mass: "200.0", shown: "199.8" }));
  });

  it("blames the temperature, not a curve, where four warm gauges fall short", async () => {
    renderWithProviders(<StraingaugePage />);
    await bar();
    press(T.play.zero);
    setSlider(T.play.temp, "40");
    setSlider(T.play.mass, "200");
    await says(fill(S.scale, { mass: "200.0", shown: "199.9" }));
  });

  it("sets up the check cases", async () => {
    renderWithProviders(<StraingaugePage />);
    await bar();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[5]));
    await says(fill(S.empty_off, { shown: "24.6" }));
    act(() => fireEvent.click(buttons[2]));
    await says(S.empty_zero);
    expect(sliderText(T.play.trim)).toMatch(/^1\.25/);
    act(() => fireEvent.click(buttons[3]));
    await says(fill(S.right, { mass: "200.0", strain: "1,001", mv: "5.01", shown: "200.0" }));
  });

  it("previews somebody on the scale, no controls", async () => {
    renderWithProviders(<StraingaugePreview paused />);
    expect(await bar()).toBeInTheDocument();
    expect(screen.getByTestId("shown")).toHaveTextContent("75.0 kg");
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

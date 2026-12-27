/**
 * The page of the two wires that measure a glow against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; the reading without the cold end and with it;
 * the platinum pair; the same wire twice; two ends equally warm and a cold end in ice; the check cases' "Set it up";
 * and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { ThermocouplePage, ThermocouplePreview } from "./thermocouple-page";

const X = E.thermocouple;
const S = X.play.status;
const filled = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent)
    .join(" ");
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
/** Types `value` into a slider's number. */
const typeIn = (name: string, value: string) => {
  const box = screen.getByRole("textbox", { name });
  act(() => fireEvent.change(box, { target: { value } }));
  act(() => fireEvent.blur(box));
};
const scene = () => screen.findByRole("img", { name: X.view_scene });

beforeEach(() => mockExperiments());

describe("the two wires that measure a glow", () => {
  it("draws the furnace, the chart and the trick, every equation explained, 20 degrees too little", async () => {
    renderWithProviders(<ThermocouplePage />);
    const drawing = await scene();
    for (const name of [X.view_chart, X.view_trick]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Three in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    expect(status()).toContain(filled(S.alone, { u: "40.48", read: "979.6", off: "20.4" }));
    expect(drawing).toHaveTextContent("40.48 mV");
    expect(drawing).toHaveTextContent("979.6 °C");
  });

  it("reads the furnace right once the cold end is counted", async () => {
    renderWithProviders(<ThermocouplePage />);
    const drawing = await scene();
    pick(X.play.countings.with);
    expect(status()).toContain("0.80");
    expect(drawing).toHaveTextContent(/1.?000\.0 °C/);
  });

  it("gives less with platinum and nothing with the same wire twice", async () => {
    renderWithProviders(<ThermocouplePage />);
    const drawing = await scene();
    pick(X.play.pairs.s);
    expect(status()).toContain(filled(S.alone, { u: "9.47", read: "990.2", off: "9.8" }));
    pick(X.play.pairs.same);
    expect(status()).toContain(S.same);
    expect(drawing).toHaveTextContent("0.00 mV");
    expect(drawing).toHaveTextContent("– °C");
  });

  it("says that two ends equally warm give nothing, and that ice needs no correction", async () => {
    renderWithProviders(<ThermocouplePage />);
    await scene();
    typeIn(`${X.play.hot} (°C)`, "50");
    typeIn(`${X.play.cold} (°C)`, "50");
    expect(status()).toContain(filled(S.level, { hot: "50" }));
    typeIn(`${X.play.cold} (°C)`, "0");
    expect(status()).toContain(filled(S.ice, { u: "2.02", hot: "50" }));
  });

  it("sets up the platinum pair with its cold end forgotten", async () => {
    renderWithProviders(<ThermocouplePage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    expect(status()).toContain(filled(S.alone, { u: "9.29", read: "974.0", off: "26.0" }));
  });

  it("previews the furnace, no controls", async () => {
    renderWithProviders(<ThermocouplePreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

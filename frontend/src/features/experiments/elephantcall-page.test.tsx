/**
 * The page of the elephants' bass against the engine's defaults (`src/test/experiments.ts`): the drawings and every equation
 * explained; noon and the clear night with what the page says of each; a lid too weak to help and air equally warm; a louder
 * night; the check cases' "Set it up"; and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { ElephantcallPage, ElephantcallPreview } from "./elephantcall-page";
import { useTried } from "./tried";

const F = E.elephantcall;
const S = F.play.status;
const NBSP = "\u00a0";
/** A status line with its distances, kilometres unless they say otherwise. */
const line = (text: string, way: string, times = "", noon = "") =>
  text.replace("{{way}}", `${way}${NBSP}km`).replace("{{times}}", times).replace("{{noon}}", `${noon}${NBSP}km`);
const says = (text: string) =>
  waitFor(() => expect(screen.getAllByRole("status").map((element) => element.textContent)).toContain(text));
const savanna = () => screen.findByRole("img", { name: F.view_savanna });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

describe("elephants talk in the bass", () => {
  it("draws the savanna, the area and the chart, every equation explained", async () => {
    renderWithProviders(<ElephantcallPage />);
    expect(await savanna()).toBeInTheDocument();
    for (const name of [F.view_area, F.view_chart]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Three in the model, two in how it is computed, five check cases.
    expect(legends()).toHaveLength(10);
    await says(line(S.shadow, "2.5"));
  });

  it("carries the call four times as far on a clear night, and back at noon as before", async () => {
    renderWithProviders(<ElephantcallPage />);
    await savanna();
    const reach = () => Number(screen.getByTestId("reach").getAttribute("width"));
    const noon = reach();
    press(F.play.night);
    await says(line(S.lid, "10.0", "4.1", "2.5"));
    expect(reach() / noon).toBeCloseTo(4.07, 2);
    press(F.play.noon);
    await says(line(S.shadow, "2.5"));
    expect(reach()).toBe(noon);
  });

  it("says when nothing bends the sound and when the lid is too weak to help", async () => {
    renderWithProviders(<ElephantcallPage />);
    await savanna();
    setSlider(F.play.warmer, "0");
    await says(line(S.even, "3.2"));
    setSlider(F.play.warmer, "0.2");
    await says(line(S.weak, "3.2"));
  });

  it("halves the night's reach when the call must arrive 3 dB louder", async () => {
    renderWithProviders(<ElephantcallPage />);
    await savanna();
    press(F.play.night);
    setSlider(F.play.needs, "50");
    await says(line(S.lid, "5.1", "2.7", "1.9"));
  });

  it("sets up the check cases", async () => {
    renderWithProviders(<ElephantcallPage />);
    await savanna();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(5);
    act(() => fireEvent.click(buttons[0]));
    await says(S.even.replace("{{way}}", `400${NBSP}m`));
    act(() => fireEvent.click(buttons[3]));
    await says(line(S.lid, "10.0", "4.1", "2.5"));
    act(() => fireEvent.click(buttons[4]));
    await says(line(S.shadow, "2.5"));
  });

  it("previews the savanna, no controls", async () => {
    renderWithProviders(<ElephantcallPreview paused />);
    expect(await savanna()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

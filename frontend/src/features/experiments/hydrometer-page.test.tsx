/**
 * The hydrometer page against the engine's defaults (`src/test/experiments.ts`): the float in both glasses and the three stems, every
 * equation explained; a sweeter juice; a warm one, which reads too little; a stem so thin that the whole scale comes out; the check
 * cases' "Set it up"; and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { HydrometerPage, HydrometerPreview } from "./hydrometer-page";
import { useTried } from "./tried";

const F = E.hydrometer;
const S = F.play.status;
/** A status line with its values. */
const line = (text: string, values: Record<string, string>) =>
  Object.entries(values).reduce((said, [key, value]) => said.replaceAll(`{{${key}}}`, value), text);
const says = (text: string) =>
  waitFor(() => expect(screen.getAllByRole("status").map((element) => element.textContent)).toContain(text));
const scene = () => screen.findByRole("img", { name: F.view_scene });
/** How high a float's naught is drawn: smaller is higher. */
const naught = (id: string) => Number(screen.getByTestId(id).getAttribute("data-naught"));

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

describe("the float that reads the sugar", () => {
  it("draws both glasses and the three stems, every equation explained", async () => {
    renderWithProviders(<HydrometerPage />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.getByRole("img", { name: F.view_stems })).toBeInTheDocument();
    // Three in the model, one in how it is computed, one in the trick, six check cases.
    expect(legends()).toHaveLength(11);
    await says(line(S.read, { mm: "104", reads: "79.0", sugar: "180" }));
    // In water at 20 °C the naught is at the surface, in the juice 104 mm above it, at 0.6 a millimetre.
    expect(naught("in-water")).toBe(152);
    expect(naught("in-juice")).toBeCloseTo(152 - 0.6 * 103.77, 1);
  });

  it("stands higher in a sweeter juice", async () => {
    renderWithProviders(<HydrometerPage />);
    await scene();
    const before = naught("in-juice");
    setSlider(F.play.sugar, 300);
    await says(line(S.read, { mm: "160", reads: "127.2", sugar: "300" }));
    expect(naught("in-juice")).toBeLessThan(before);
    expect(naught("in-water")).toBe(152);
  });

  it("reads too little in a warm juice", async () => {
    renderWithProviders(<HydrometerPage />);
    await scene();
    setSlider(F.play.celsius, 30);
    await says(line(S.temperature, { celsius: "30", reads: "75.6", right: "79.0", sugar: "171", real: "180" }));
    // In water the naught has sunk below the surface.
    expect(naught("in-water")).toBeGreaterThan(152);
  });

  it("lifts the whole scale out on a stem that is too thin", async () => {
    renderWithProviders(<HydrometerPage />);
    await scene();
    setSlider(F.play.stem, 4);
    await says(line(S.off, { last: "56" }));
    expect(await scene()).toHaveTextContent(F.scene.off);
  });

  it("sets up the check cases", async () => {
    renderWithProviders(<HydrometerPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[4]));
    await says(line(S.read, { mm: "110", reads: "83.7", sugar: "192" }));
    act(() => fireEvent.click(buttons[5]));
    await says(line(S.read, { mm: "62", reads: "83.7", sugar: "192" }));
  });

  it("previews the float, no controls", async () => {
    renderWithProviders(<HydrometerPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(naught("in-juice")).toBeLessThan(naught("in-water"));
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

/**
 * The quenched blade's page against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; the thin blade hard
 * right through at the start, the thick plate with a hard skin only, the furnace's soft one, and what lies between;
 * the film and its way out; the check cases' "Set it up"; the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { SteelPage, SteelPreview } from "./steel-page";

const S = E.steel;
const P = S.play;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const scene = () => screen.findByRole("img", { name: S.view_cut });
const START = fill(P.status.hard, { middle: "64", face: "64" });

beforeEach(() => mockExperiments());

describe("hard by quenching", () => {
  it("draws the cut and both charts, every equation explained, the thin blade cold and hard at first", async () => {
    renderWithProviders(<SteelPage />);
    await scene();
    for (const name of [S.view_race, S.view_thick]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Four in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    expect(await screen.findByText(START)).toBeInTheDocument();
  });

  it("gives a thick plate a hard skin only", async () => {
    renderWithProviders(<SteelPage />);
    await scene();
    press(P.thick);
    expect(sliderText(P.thickness)).toMatch(/^25\.0\b/);
    expect(await screen.findByText(fill(P.status.skin, { middle: "41", face: "61", mm: "1.3" }))).toBeInTheDocument();
    press(P.thin);
    expect(await screen.findByText(START)).toBeInTheDocument();
  });

  it("calls a blade neither hard right through nor a skin where its middle is half pearlite", async () => {
    renderWithProviders(<SteelPage />);
    await scene();
    pick(S.media.water);
    setSlider(P.thickness, 16.4);
    const part = fill(P.status.part, { middle: "55", face: "61", share: "49" });
    expect(await screen.findByText(part)).toBeInTheDocument();
    setSlider(P.thickness, 16.6);
    const deep = fill(P.status.deep, { middle: "55", face: "61", share: "51", mm: "4.0" });
    expect(await screen.findByText(deep)).toBeInTheDocument();
    pick(S.media.oil);
    setSlider(P.thickness, 4);
    const oil = fill(P.status.part, { middle: "59", face: "59", share: "30" });
    expect(await screen.findByText(oil)).toBeInTheDocument();
  });

  it("leaves the blade soft in the furnace, whatever its thickness", async () => {
    renderWithProviders(<SteelPage />);
    await scene();
    pick(S.media.furnace);
    const soft = fill(P.status.soft, { middle: "15", share: "100" });
    expect(await screen.findByText(soft)).toBeInTheDocument();
    setSlider(P.thickness, 1);
    expect(await screen.findByText(soft)).toBeInTheDocument();
  });

  it("shows the cooling, and goes to the end when asked or when the blade is changed", async () => {
    renderWithProviders(<SteelPage />);
    await scene();
    press(P.cool);
    expect(await screen.findByText(P.status.cooling)).toBeInTheDocument();
    press(P.skip);
    expect(await screen.findByText(START)).toBeInTheDocument();
    press(P.cool);
    setSlider(P.thickness, 5);
    expect(await screen.findByRole("button", { name: P.cool })).toBeInTheDocument();
  });

  it("sets a check case up, its medium and its thickness", async () => {
    renderWithProviders(<SteelPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[2]));
    expect(sliderText(P.thickness)).toMatch(/^8\.4\b/);
    expect(screen.getByRole("radio", { name: S.media.air })).toBeChecked();
  });

  it("previews the thick plate, without a control", async () => {
    renderWithProviders(<SteelPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryAllByRole("button")).toHaveLength(0);
  });
});

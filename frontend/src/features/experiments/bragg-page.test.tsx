/**
 * The page "The pattern behind the crystal" against a mocked engine whose defaults are the
 * real engine's (`src/test/experiments.ts`): the grain, the film, the chart and the trick,
 * every equation explained; the dots one after another; a press on the film; the words
 * for every arrangement, for green light and for a wave too long; the film recorded anew; the
 * check cases' "Set it up"; and the preview.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { BraggPage, BraggPreview } from "./bragg-page";
import { SCENE } from "./bragg-paint";
import { useTried } from "./tried";

const M = E.bragg;
const S = M.play.status;
const fill = (line: string, values: { [name: string]: string }) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const says = (line: string) =>
  waitFor(() => expect(screen.getAllByRole("status").map((element) => element.textContent)).toContain(line));
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const choose = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const crystal = () => screen.findByRole("img", { name: M.view_crystal });
const tile = (label: string) => screen.getByText(label).closest(".\\@container")?.textContent ?? "";
const ray = (deg: string, pm: string) => fill(S.ray, { deg, pm });

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

describe("the pattern behind the crystal", () => {
  it("draws the grain with its film, the chart and the trick, every equation explained", async () => {
    renderWithProviders(<BraggPage />);
    await crystal();
    for (const name of [M.view_chart, M.view_rows, M.view_stack])
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Four in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    const marks = screen.getByRole("img", { name: M.view_chart }).querySelectorAll("text");
    expect([...marks].map((text) => text.textContent).slice(0, 4)).toEqual(["282", "199", "141", "126"]);
    expect(tile(M.play.count_tile)).toContain("161");
  });

  it("goes from dot to dot, begins again after the last, and says which rows are in step", async () => {
    renderWithProviders(<BraggPage />);
    await crystal();
    for (const [deg, pm] of [
      ["31.7", "282"],
      ["45.4", "199"],
      ["66.2", "141"],
      ["75.3", "126"],
      ["31.7", "282"],
    ]) {
      press(M.play.next);
      await says(ray(deg, pm));
    }
    expect(tile(M.play.leaves_tile)).toContain("31.7");
    expect(tile(M.play.dot_tile)).toContain("2.4");
    // Turned a little on, no ray leaves; the figures of the ray are empty.
    setSlider(M.play.turn, "120");
    await says(S.no_ray);
    expect(tile(M.play.rows_tile)).toContain("—");
  });

  it("turns the grain to the dot pressed on the film, and to none beside it", async () => {
    renderWithProviders(<BraggPage />);
    const canvas = await crystal();
    vi.spyOn(canvas, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, SCENE.width, SCENE.height));
    // A little beside the dot of the slanting rows, up and to the right of the middle.
    const off = (SCENE.rim * 154.06) / 2 / 282 + 2;
    act(() => fireEvent.click(canvas, { clientX: SCENE.film + off, clientY: SCENE.middle - off }));
    await says(ray("45.4", "199"));
    const turned = sliderText(M.play.turn);
    act(() => fireEvent.click(canvas, { clientX: 20, clientY: 20 }));
    expect(sliderText(M.play.turn)).toBe(turned);
  });

  it("has a sentence for every arrangement, for green light and for a wave too long", async () => {
    renderWithProviders(<BraggPage />);
    await crystal();
    press(M.play.next);
    choose(M.play.graphite);
    await says(ray("42.4", "213"));
    expect(tile(M.play.longest_tile)).toContain("426");
    choose(M.play.quasi);
    await says(ray("27.6", "323"));
    expect(tile(M.play.longest_tile)).toContain("—");
    choose(M.play.glass);
    await says(S.glass);
    expect(screen.getByRole("button", { name: M.play.next })).toBeDisabled();
    expect(tile(M.play.longest_tile)).toContain("—");
    choose(M.play.salt);
    setSlider(M.play.width, "1");
    await waitFor(() => expect(tile(M.play.dot_tile)).toContain("9.4"));
    choose(M.play.green_light);
    await says(S.green);
    expect(screen.getByRole("slider", { name: M.play.wavelength })).toBeDisabled();
    choose(M.play.xray);
    await waitFor(() => expect(sliderText(M.play.wavelength)).toMatch(/^154/));
    act(() => fireEvent.keyDown(screen.getByRole("slider", { name: M.play.wavelength }), { key: "End" }));
    const slider = screen.getByRole("slider", { name: M.play.wavelength }) as HTMLInputElement;
    setSlider(M.play.wavelength, slider.max);
    await says(fill(S.too_long, { pm: "564" }));
    expect(screen.getByRole("button", { name: M.play.next })).toBeDisabled();
  });

  it("sets up graphite from its check case, turned to the first dot", async () => {
    renderWithProviders(<BraggPage />);
    await crystal();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[4]));
    await says(ray("42.4", "213"));
    expect(screen.getByRole("radio", { name: M.play.graphite })).toBeChecked();
  });

  it("previews the grain and its film alone, no controls", async () => {
    renderWithProviders(<BraggPreview paused />);
    expect(await crystal()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

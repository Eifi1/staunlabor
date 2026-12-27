/**
 * The clothes line's page against the engine's defaults (`src/test/experiments.ts`): the four drawings, every equation
 * explained; the sag halved four times and what it costs; the towel taken off; the slackline; the check cases' "Set it up";
 * and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { ClotheslinePage, ClotheslinePreview } from "./clothesline-page";
import { forceText } from "./clothesline-views";
import { useTried } from "./tried";

const F = E.clothesline;
const S = F.play.status;
const NBSP = "\u00a0";
/** A status line with its values; the pull is written as the page writes it. */
const line = (text: string, sag: string, newtons: number, times = "") =>
  text
    .replace("{{sag}}", sag.replace(" ", NBSP))
    .replace("{{pull}}", forceText(newtons, "en"))
    .replace("{{times}}", times);
const says = (text: string) =>
  waitFor(() => expect(screen.getAllByRole("status").map((element) => element.textContent)).toContain(text));
const scene = () => screen.findByRole("img", { name: F.view_scene });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

describe("the line that never gets straight", () => {
  it("draws the line with its towel, magnified, in the chart and the triangles, every equation explained", async () => {
    renderWithProviders(<ClotheslinePage />);
    expect(await scene()).toBeInTheDocument();
    for (const name of [F.view_close, F.view_chart, F.view_triangles])
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Two in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(9);
    expect(screen.getByTestId("load")).toBeInTheDocument();
    await says(line(S.loaded, "10.7 cm", 119, "11.7"));
  });

  it("halves the sag for twice the pull until the slider ends", async () => {
    renderWithProviders(<ClotheslinePage />);
    await scene();
    press(F.play.halve);
    await says(line(S.loaded, "5.4 cm", 237, "23.3"));
    for (let k = 0; k < 3; k++) press(F.play.halve);
    await says(line(S.loaded, "6.7 mm", 1895, "186"));
    expect(screen.getByRole("button", { name: F.play.halve })).toBeDisabled();
  });

  it("is not straight without the towel either", async () => {
    renderWithProviders(<ClotheslinePage />);
    await scene();
    press(F.play.unload);
    await says(line(S.bare, "4.6 mm", 100));
    expect(screen.queryByTestId("load")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: F.play.unload })).toBeDisabled();
    setSlider(F.play.tight, "2000");
    await says(line(S.bare, "0.23 mm", 2000));
  });

  it("changes to the slackline and back", async () => {
    renderWithProviders(<ClotheslinePage />);
    await scene();
    act(() => fireEvent.click(screen.getByRole("radio", { name: F.play.kind_slack })));
    await says(line(S.loaded, "54.7 cm", 3615.49, "4.6"));
    expect(screen.getByRole("slider", { name: F.play.person })).toBeInTheDocument();
    act(() => fireEvent.click(screen.getByRole("radio", { name: F.play.kind_line })));
    await says(line(S.loaded, "10.7 cm", 119, "11.7"));
  });

  it("sets up the check cases", async () => {
    renderWithProviders(<ClotheslinePage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    await says(line(S.loaded, "43.7 cm", 3952, "5.7"));
    act(() => fireEvent.click(buttons[2]));
    await says(line(S.loaded, "2.5 cm", 509, "50.0"));
  });

  it("previews the line with its towel, no controls", async () => {
    renderWithProviders(<ClotheslinePreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.getByTestId("load")).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

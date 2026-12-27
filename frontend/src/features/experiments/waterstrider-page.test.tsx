/**
 * The page of the runner on the water against the engine's defaults (`src/test/experiments.ts`): the drawings, every equation
 * explained; the animal standing, with thirteen on its back and with one too many, too large, on soapy water, and on soapy water
 * with dry legs; another species; the check cases' "Set it up"; and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { useTried } from "./tried";
import { WaterstriderPage, WaterstriderPreview } from "./waterstrider-page";

const F = E.waterstrider;
const S = F.play.status;
const fill = (text: string, values: Record<string, string>) =>
  Object.entries(values).reduce((line, [key, value]) => line.replace(`{{${key}}}`, value), text);
// The kit's stat tiles have status regions of their own: the page's line is found among them by its text.
const says = (text: string) =>
  waitFor(() => expect(screen.getAllByRole("status").map((element) => element.textContent)).toContain(text));
const scene = () => screen.findByRole("img", { name: F.view_scene });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));

const STANDS = fill(S.stands, { load: "0.47", most: "6.67" });

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

describe("the runner on the water", () => {
  it("opens with the animal standing, the drawings there and every equation explained", async () => {
    renderWithProviders(<WaterstriderPage />);
    expect(await scene()).toBeInTheDocument();
    for (const name of [F.view_dimple, F.view_chart]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Three in the model, one in how it is computed, one in the trick, six check cases.
    expect(legends()).toHaveLength(11);
    expect(screen.getByTestId("stands")).toBeInTheDocument();
    expect(screen.getAllByTestId("pull")).toHaveLength(2);
    await says(STANDS);
  });

  it("carries thirteen more, and breaks through under the fourteenth", async () => {
    renderWithProviders(<WaterstriderPage />);
    await scene();
    setSlider(F.play.riders, "13");
    await says(fill(S.carries, { riders: "13", load: "6.59", most: "6.67" }));
    expect(screen.getAllByTestId("rider")).toHaveLength(13);
    press(F.play.one_more);
    await says(fill(S.sinks, { load: "7.06", most: "6.67" }));
    expect(screen.getByTestId("sunk")).toBeInTheDocument();
    expect(screen.queryByTestId("pull")).not.toBeInTheDocument();
  });

  it("is too heavy at four times the size", async () => {
    renderWithProviders(<WaterstriderPage />);
    await scene();
    setSlider(F.play.times, "4");
    await says(fill(S.sinks, { load: "30.13", most: "26.67" }));
  });

  it("sinks on soapy water, and stands on it again with dry legs", async () => {
    renderWithProviders(<WaterstriderPage />);
    await scene();
    press(F.play.soap);
    await says(S.wet);
    setSlider(F.play.contact, "168");
    await says(fill(S.stands, { load: "0.47", most: "3.30" }));
    press(F.play.clean);
    await says(STANDS);
  });

  it("weighs another species", async () => {
    renderWithProviders(<WaterstriderPage />);
    await scene();
    act(() => fireEvent.click(screen.getByRole("radio", { name: /gigas/ })));
    await says(fill(S.stands, { load: "4.06", most: "36.98" }));
  });

  it("sets up the check cases", async () => {
    renderWithProviders(<WaterstriderPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    await says(fill(S.stands, { load: "4.06", most: "36.98" }));
    act(() => fireEvent.click(buttons[5]));
    await says(fill(S.carries, { riders: "10", load: "5.18", most: "6.67" }));
    act(() => fireEvent.click(buttons[0]));
    await says(STANDS);
  });

  it("previews the animal with five on its back, no controls", async () => {
    renderWithProviders(<WaterstriderPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.getAllByTestId("rider")).toHaveLength(5);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

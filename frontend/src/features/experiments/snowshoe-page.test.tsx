/**
 * The snow's page against the engine's defaults (`src/test/experiments.ts`): the four drawings, every equation explained; the
 * snowshoes on and off, new snow, a moose, the lightest load and the edge of carrying; the check cases' "Set it up"; the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { SnowshoePage, SnowshoePreview } from "./snowshoe-page";
import { useTried } from "./tried";

const F = E.snowshoe;
const S = F.play.status;
const NBSP = "\u00a0";
/** A line with its values put in. */
const line = (text: string, values: Record<string, string>) =>
  Object.entries(values).reduce((said, [name, value]) => said.replace(`{{${name}}}`, value), text);
const soled = (who: string, times: string) => line(S.soled, { who, times });
const says = (text: string) =>
  waitFor(() => expect(screen.getAllByRole("status").map((element) => element.textContent)).toContain(text));
const snow = () => screen.findByRole("img", { name: F.view_snow });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const walks = (walker: string) =>
  act(() => fireEvent.change(screen.getByRole("combobox", { name: F.play.walker }), { target: { value: walker } }));

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

describe("why the hare does not sink in", () => {
  it("draws the person in the snow and the hare on it, every equation explained", async () => {
    renderWithProviders(<SnowshoePage />);
    expect(await snow()).toBeInTheDocument();
    for (const name of [F.view_chart, F.view_measured, F.view_ladder])
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Four in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    // The person's shoe and the hare's two feet.
    expect(screen.getAllByTestId("sole")).toHaveLength(3);
    await says(line(S.sinks, { who: F.who.person, sink: `25${NBSP}cm`, dense: "257" }));
    expect(screen.getByText(`${F.who.hare}: 0.0${NBSP}cm`, { normalizer: (text) => text })).toBeInTheDocument();
  });

  it("straps the snowshoes on and off", async () => {
    renderWithProviders(<SnowshoePage />);
    await snow();
    press(F.play.on);
    await says(line(S.sinks, { who: soled(F.who.person, "4.9"), sink: `3.0${NBSP}cm`, dense: "158" }));
    press(F.play.off);
    await says(line(S.sinks, { who: F.who.person, sink: `25${NBSP}cm`, dense: "257" }));
  });

  it("lets the hare sink too in new snow", async () => {
    renderWithProviders(<SnowshoePage />);
    await snow();
    press(F.play.new_snow);
    await says(line(S.sinks, { who: F.who.person, sink: `37${NBSP}cm`, dense: "257" }));
    expect(screen.getByText(`${F.who.hare}: 10${NBSP}cm`, { normalizer: (text) => text })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: F.play.new_snow })).toBeDisabled();
  });

  it("sends a moose across, on four feet, and carries it on dense snow", async () => {
    renderWithProviders(<SnowshoePage />);
    await snow();
    walks("moose");
    await says(line(S.sinks, { who: F.who.moose, sink: `35${NBSP}cm`, dense: "360" }));
    expect(screen.getAllByTestId("sole")).toHaveLength(4);
    setSlider(F.play.density, "400");
    await says(line(S.carried, { who: F.who.moose, dense: "360" }));
  });

  it("says when a load is carried by the lightest snow there is", async () => {
    renderWithProviders(<SnowshoePage />);
    await snow();
    walks("lynx");
    setSlider(F.play.sole, "6");
    await says(line(S.light, { who: soled(F.who.lynx, "6.0") }));
  });

  it("sets up the check cases", async () => {
    renderWithProviders(<SnowshoePage />);
    await snow();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    await says(line(S.carried, { who: F.who.person, dense: "257" }));
    act(() => fireEvent.click(buttons[3]));
    await says(line(S.sinks, { who: F.who.wolf, sink: `25${NBSP}cm`, dense: "260" }));
  });

  it("previews the snow alone, no controls", async () => {
    renderWithProviders(<SnowshoePreview paused />);
    expect(await snow()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

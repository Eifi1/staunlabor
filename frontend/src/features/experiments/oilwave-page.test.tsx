/**
 * The page of the oil that calms the waves against the engine's defaults (`src/test/experiments.ts`): the drawings, every equation
 * explained; what the status says before the start, on the way, with the oiled water smooth, with both smooth, without oil and
 * under a film that does little; the check cases' "Set it up"; and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { OilwavePage, OilwavePreview } from "./oilwave-page";
import { useTried } from "./tried";

const F = E.oilwave;
const S = F.play.status;
const fill = (text: string, values: Record<string, string>) =>
  Object.entries(values).reduce((line, [key, value]) => line.replace(`{{${key}}}`, value), text);
// The kit's stat tiles have status regions of their own: the page's line is found among them by its text.
const says = (text: string) =>
  waitFor(() => expect(screen.getAllByRole("status").map((element) => element.textContent)).toContain(text));
const scene = () => screen.findByRole("img", { name: F.view_water });
const type = (label: string, unit: string, value: string) => {
  const field = screen.getByRole("textbox", { name: `${label} (${unit})` });
  fireEvent.change(field, { target: { value } });
  fireEvent.blur(field);
};

const READY = fill(S.ready, { clean: "88", oiled: "3.8" });

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

describe("the oil that calms the waves", () => {
  it("opens with both waters rough, the drawings there and every equation explained", async () => {
    renderWithProviders(<OilwavePage />);
    expect(await scene()).toBeInTheDocument();
    for (const name of [F.view_layer, F.view_chart]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Four in the model, one in how it is computed, one in the trick, six check cases.
    expect(legends()).toHaveLength(12);
    await says(READY);
  });

  it("tells how high the waves still are at the moments the reader picks", async () => {
    renderWithProviders(<OilwavePage />);
    await scene();
    setSlider(F.play.at, "10");
    await says(fill(S.going, { at: "10.0", clean: "92", oiled: "16" }));
    setSlider(F.play.at, "30");
    await says(fill(S.calm, { at: "30.0", clean: "79" }));
  });

  it("says so when the short waves are gone on both waters", async () => {
    renderWithProviders(<OilwavePage />);
    await scene();
    type(F.play.wave, "cm", "2");
    setSlider(F.play.at, "30");
    await says(fill(S.both, { at: "30.0" }));
  });

  it("has two equal waters without oil", async () => {
    renderWithProviders(<OilwavePage />);
    await scene();
    expect(screen.getByTestId("layer")).toBeInTheDocument();
    type(F.play.film, "mN/m", "0");
    await says(S.bare);
    expect(screen.queryByTestId("layer")).not.toBeInTheDocument();
    expect(screen.getAllByText(F.water.bare)).toHaveLength(2);
  });

  it("says that long waves hardly feel the film", async () => {
    renderWithProviders(<OilwavePage />);
    await scene();
    type(F.play.wave, "cm", "60");
    await says(fill(S.little, { times: "1.72" }));
  });

  it("sets up the check cases", async () => {
    renderWithProviders(<OilwavePage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    expect(screen.getByRole("slider", { name: F.play.film })).toHaveValue("44.5");
    act(() => fireEvent.click(buttons[3]));
    await says(S.bare);
    act(() => fireEvent.click(buttons[4]));
    await says(READY);
  });

  it("previews the water growing calm, no controls", async () => {
    renderWithProviders(<OilwavePreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.getByTestId("oiled")).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

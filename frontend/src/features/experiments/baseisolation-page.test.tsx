/**
 * The house on cushions' page against the engine's defaults (`src/test/experiments.ts`): the four drawings, every
 * equation explained; a sixth of the jolt for 16 cm; the lakebed, where little is left of it, and bearings without
 * damping, where they make it worse; another quake; the check cases' "Set it up"; and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { BaseisolationPage, BaseisolationPreview } from "./baseisolation-page";
import { useTried } from "./tried";

const T = E.baseisolation;
const S = T.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const says = (text: string) =>
  waitFor(() => expect(screen.getAllByRole("status").map((element) => element.textContent)).toContain(text));
const scene = () => screen.findByRole("img", { name: T.view_scene });
const WIDE = fill(S.wide, { gap: "40" });

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

describe("the house on cushions", () => {
  it("draws the houses, the traces and both spectra, every equation explained, a sixth of the jolt left", async () => {
    renderWithProviders(<BaseisolationPage />);
    expect(await scene()).toBeInTheDocument();
    for (const name of [T.view_traces, T.view_chart, T.view_trick]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // Two in the model, three in how it is computed, five check cases.
    expect(legends()).toHaveLength(10);
    expect(screen.getAllByTestId("house")).toHaveLength(2);
    await says(fill(S.little, { percent: "16", room: "16" }));
    expect(screen.getByText(fill(T.scene.caption, { times: "18" }))).toBeInTheDocument();
    expect(screen.getByText(fill(T.traces.fixed, { most: "0.71" }))).toBeInTheDocument();
    expect(screen.getByText(fill(T.traces.isolated, { most: "0.11" }))).toBeInTheDocument();
  });

  it("leaves little of the help on the lakebed, and none without damping", async () => {
    renderWithProviders(<BaseisolationPage />);
    await scene();
    setSlider(T.play.ground, "2.5");
    await says(`${fill(S.some, { percent: "78", room: "64" })} ${WIDE}`);
    setSlider(T.play.damping, "2");
    await says(`${fill(S.worse, { percent: "166", room: "142" })} ${WIDE}`);
  });

  it("says so where the widest movements are drawn smaller than they are", async () => {
    renderWithProviders(<BaseisolationPage />);
    await scene();
    setSlider(T.play.ground, "3");
    setSlider(T.play.strength, "0.6");
    await waitFor(() => expect(screen.getByText(fill(T.scene.caption, { times: "1.2" }))).toBeInTheDocument());
    setSlider(T.play.bearing, "3");
    setSlider(T.play.damping, "2");
    await waitFor(() => expect(screen.getByText(fill(T.scene.caption, { times: "0.8" }))).toBeInTheDocument());
  });

  it("draws another quake", async () => {
    renderWithProviders(<BaseisolationPage />);
    await scene();
    act(() => fireEvent.click(screen.getByRole("button", { name: T.play.another })));
    await says(fill(S.little, { percent: "19", room: "19" }));
  });

  it("sets up the check cases, the whole quake written", async () => {
    renderWithProviders(<BaseisolationPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(5);
    act(() => fireEvent.click(buttons[1]));
    await says(fill(S.little, { percent: "15", room: "11" }));
    expect(sliderText(T.play.bearing)).toMatch(/^2\.0/);
    expect(screen.getByTestId("felt-fixed")).toHaveTextContent(fill(T.scene.felt, { felt: "0.87" }));
    act(() => fireEvent.click(buttons[0]));
    await says(fill(S.little, { percent: "16", room: "16" }));
    expect(screen.getByTestId("felt-fixed")).toHaveTextContent(fill(T.scene.felt, { felt: "0.71" }));
  });

  it("previews the two houses in the quake, no controls", async () => {
    renderWithProviders(<BaseisolationPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.getAllByTestId("house")).toHaveLength(2);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

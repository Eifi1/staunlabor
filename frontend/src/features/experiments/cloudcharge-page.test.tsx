/**
 * The charging cloud's page against the engine's defaults (`src/test/experiments.ts`): the cloud, the chart and the trick's bars, every equation
 * explained; the clock running to the hour's end; the field growing, the first flash and its bolt; the layer in which nothing is parted; small soft
 * hail without a flash; the check cases' "Set it up"; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { CloudchargePage, CloudchargePreview } from "./cloudcharge-page";

const X = E.cloudcharge;
const S = X.play.status;
const plain = (text: string | null | undefined) => (text ?? "").replaceAll("\u00a0", " ");
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The line beside the drawing: the kit's tiles have empty status regions of their own, so it is found by its words. */
const lines = () => screen.getAllByRole("status").map((element) => plain(element.textContent));
const says = (line: string, values: Record<string, string> = {}) =>
  waitFor(() => expect(lines()).toContain(plain(fill(line, values))));
const cloud = () => screen.findByRole("img", { name: X.view_cloud });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const setUp = async (index: number) => {
  const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
  expect(buttons).toHaveLength(5);
  act(() => fireEvent.click(buttons[index]));
};

/** Frames by hand, each a twentieth of a second: the page's loop counts no longer step. */
let frames: FrameRequestCallback[] = [];
let now = 0;
const passSeconds = (seconds: number) => {
  for (let i = 0; i < seconds * 20; i += 1) {
    act(() => {
      now += 50;
      const due = frames;
      frames = [];
      due.forEach((frame) => frame(now));
    });
  }
};

beforeEach(() => {
  mockExperiments();
  frames = [];
  now = 0;
  vi.stubGlobal("requestAnimationFrame", (frame: FrameRequestCallback) => frames.push(frame));
  vi.stubGlobal("cancelAnimationFrame", () => {
    frames = [];
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("the cloud that charges itself", () => {
  it("draws the cloud, the chart and the bars by height, every equation explained", async () => {
    renderWithProviders(<CloudchargePage />);
    expect(await cloud()).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_field })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_heights })).toBeInTheDocument();
    // Two in the model, one in how it is computed, one in the trick, five check cases.
    expect(legends()).toHaveLength(9);
  });

  it("runs its hour and stops there, eight flashes on", async () => {
    renderWithProviders(<CloudchargePage />);
    await cloud();
    press(PLAY.restart);
    // However many frames the run loses at its start, after sixty-four seconds it has ended.
    passSeconds(64);
    await says(S.flashed, { min: "60.0", flashes: "8", field: "131", most: "186" });
  }, 180_000);

  it("grows its field and lets the first flash go after a quarter of an hour", async () => {
    renderWithProviders(<CloudchargePage />);
    await cloud();
    setSlider(X.play.time, "10");
    await says(S.grows, { min: "10.0", charge: "10.0", field: "128", most: "186" });
    expect(screen.queryByTestId("bolt")).not.toBeInTheDocument();
    setSlider(X.play.time, "15.1");
    await says(S.flashed, { min: "15.1", flashes: "1", field: "111", most: "186" });
    expect(screen.getByTestId("bolt")).toBeInTheDocument();
  });

  it("parts nothing at the turning temperature, and swaps the signs above it", async () => {
    renderWithProviders(<CloudchargePage />);
    await cloud();
    setSlider(X.play.time, "10");
    press(X.play.clouds.turning);
    await says(S.neutral, { min: "10.0" });
    expect(screen.getByText(X.scene.graupel_none)).toBeInTheDocument();
    press(X.play.clouds.warm);
    await says(S.grows, { min: "10.0", charge: "10.0", field: "128", most: "186" });
    expect(screen.getByText(X.scene.graupel_plus)).toBeInTheDocument();
    expect(screen.getByText(X.scene.crystals_minus)).toBeInTheDocument();
  });

  it("has no flash within the hour with small soft hail", async () => {
    renderWithProviders(<CloudchargePage />);
    await cloud();
    setSlider(X.play.size_mm, "1.5");
    setSlider(X.play.time, "60");
    await says(S.none, { field: "124", most: "186" });
    expect(screen.getAllByText(X.play.no_flash).length).toBeGreaterThan(0);
  });

  it("sets up the check at the turning temperature", async () => {
    renderWithProviders(<CloudchargePage />);
    await cloud();
    await setUp(2);
    await says(S.neutral, { min: "0.0" });
    expect(plain(sliderText(X.play.temp_c))).toMatch(/15\.0/);
  });

  it("previews the cloud, no controls", async () => {
    renderWithProviders(<CloudchargePreview paused />);
    expect(await cloud()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

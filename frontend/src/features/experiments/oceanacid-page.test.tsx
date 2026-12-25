/**
 * The page of the sea that turns more acidic against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the drawings, every equation explained; the sea of 2025,
 * 1750 and the scenarios; the cold water in which the shell dissolves; the run and what ends it;
 * the check cases' "Set it up"; the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { OceanacidPage, OceanacidPreview } from "./oceanacid-page";

const O = E.oceanacid;
const P = O.play;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const scene = () => screen.findByRole("img", { name: O.view_scene });
const NOW = fill(P.status.stands, { ph: "8.02", times: "1.42", share: "76", omega: "2.60" });

beforeEach(() => mockExperiments());

describe("the sea that turns more acidic", () => {
  it("draws the water, the chart and the trick, every equation explained, the air of 2025 at first", async () => {
    renderWithProviders(<OceanacidPage />);
    await scene();
    for (const name of [O.view_chart, O.view_share]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Four in the model, one in the trick, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    expect(await screen.findByText(NOW)).toBeInTheDocument();
    expect(sliderText(P.co2)).toMatch(/^426\b/);
  });

  it("goes back to 1750 and on to the highest scenario, where the mean sea's shell still stands", async () => {
    renderWithProviders(<OceanacidPage />);
    await scene();
    press(P.y1750);
    expect(
      await screen.findByText(fill(P.status.stands, { ph: "8.18", times: "1.00", share: "100", omega: "3.44" })),
    ).toBeInTheDocument();
    press(P.high);
    expect(
      await screen.findByText(fill(P.status.stands, { ph: "7.65", times: "3.40", share: "35", omega: "1.22" })),
    ).toBeInTheDocument();
    press(P.y2025);
    expect(await screen.findByText(NOW)).toBeInTheDocument();
  });

  it("dissolves the shell in polar water under 600 ppm, not in the tropics", async () => {
    renderWithProviders(<OceanacidPage />);
    await scene();
    setSlider(P.co2, 600);
    press(P.polar);
    expect(
      await screen.findByText(fill(P.status.dissolves, { ph: "7.87", times: "2.01", share: "53", omega: "0.97" })),
    ).toBeInTheDocument();
    expect(screen.getByText(O.scene.dissolves)).toBeInTheDocument();
    press(P.tropical);
    expect(
      await screen.findByText(fill(P.status.stands, { ph: "7.90", times: "1.87", share: "61", omega: "2.57" })),
    ).toBeInTheDocument();
    expect(screen.getByText(O.scene.stands)).toBeInTheDocument();
  });

  it("lets the carbon dioxide rise when started, until the reader sets something", async () => {
    renderWithProviders(<OceanacidPage />);
    await scene();
    press(PLAY.start);
    expect(await screen.findByText(P.status.rising)).toBeInTheDocument();
    press(P.low);
    expect(
      await screen.findByText(fill(P.status.stands, { ph: "8.05", times: "1.33", share: "80", omega: "2.75" })),
    ).toBeInTheDocument();
  });

  it("sets a check case up, its air and its water", async () => {
    renderWithProviders(<OceanacidPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[5]));
    expect(sliderText(P.co2)).toMatch(/^511\b/);
    expect(sliderText(P.temp)).toMatch(/^0\.0\b/);
  });

  it("previews the cold sea, without a control", async () => {
    renderWithProviders(<OceanacidPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryAllByRole("button")).toHaveLength(0);
  });
});

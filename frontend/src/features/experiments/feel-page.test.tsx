/**
 * Feeling a current's page against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the scene, the chart and the trick's
 * chart, every equation explained; the knob at naught with nobody feeling it,
 * the first from 16.06 V; "To the first tingle" at 16.1 V, all only from
 * 1600.2 V; wet fingers, the first from 1.7 V and every one by 25 V; direct
 * current with no standard's lines; a check case's "Set it up"; the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { checkCases } from "./checks";
import { FeelPage, FeelPreview } from "./feel-page";
import { useTried } from "./tried";

const F = E.feel;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
/** The play's line under the knob: the current's band, then who may feel it. */
const status = () =>
  screen.getAllByRole("status").find((element) => element.textContent?.includes(" mA "))?.textContent;
const band = (u: string, low: string, high: string) => fill(F.play.status.band, { u, low, high });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const scene = () => screen.findByRole("img", { name: F.view_scene });

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

describe("feeling a current", () => {
  it("draws the fingers, the chart and the trick, every equation explained, nobody feeling it at naught", async () => {
    renderWithProviders(<FeelPage />);
    await scene();
    expect(screen.getByRole("img", { name: F.view_chart })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: F.view_trick })).toBeInTheDocument();
    // Three in the model, one in how it is computed, and each check case's.
    expect(checkCases("feel")).toHaveLength(6);
    expect(legends()).toHaveLength(4 + 6);
    expect(status()).toBe(`${band("0.0", "0.000", "0.000")} ${fill(F.play.status.none, { first: "16.06" })}`);
    expect(screen.getByText(F.sweet.numbers)).toBeInTheDocument();
    expect(screen.getByText(F.model.volts_numbers)).toBeInTheDocument();
  });

  it("turns the knob to the first tingle at 16.1 V, where all of them need 1600.2 V", async () => {
    renderWithProviders(<FeelPage />);
    await scene();
    press(F.play.to_first);
    await waitFor(() => expect(sliderText(F.play.volts)).toMatch(/^16\.1\b/));
    expect(status()).toBe(`${band("16.1", "0.008", "0.200")} ${fill(F.play.status.some, { all: "1,600.2" })}`);
    expect(screen.getByRole("button", { name: F.play.to_first })).toBeDisabled();
  });

  it("with wet fingers the first may feel it from 1.7 V and all of them do at 25 V", async () => {
    renderWithProviders(<FeelPage />);
    await scene();
    pick(F.play.wet);
    await waitFor(() => expect(status()).toContain(fill(F.play.status.none, { first: "1.66" })));
    press(F.play.to_first);
    await waitFor(() =>
      expect(status()).toBe(`${band("1.7", "0.056", "0.205")} ${fill(F.play.status.some, { all: "24.2" })}`),
    );
    setSlider(F.play.volts, "25");
    await waitFor(() => expect(status()).toBe(`${band("25.0", "0.825", "3.012")} ${F.play.status.all}`));
  });

  it("draws the standard's lines for alternating current only", async () => {
    renderWithProviders(<FeelPage />);
    await scene();
    expect(screen.getByText(`${F.chart.perceived} 0.5 mA`)).toBeInTheDocument();
    pick(F.play.dc);
    await waitFor(() => expect(status()).toContain(fill(F.play.status.none, { first: "12.61" })));
    expect(screen.queryByText(`${F.chart.perceived} 0.5 mA`)).not.toBeInTheDocument();
    expect(screen.getByText(F.play.groups.ages)).toBeInTheDocument();
  });

  it("sets up the wet fingers just past the standard's 0.5 mA", async () => {
    renderWithProviders(<FeelPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[5]));
    await waitFor(() =>
      expect(status()).toBe(`${band("4.2", "0.139", "0.506")} ${fill(F.play.status.some, { all: "24.2" })}`),
    );
  });

  it("previews the knob turning up, no controls", async () => {
    renderWithProviders(<FeelPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

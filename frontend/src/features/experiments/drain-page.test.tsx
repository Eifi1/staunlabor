/**
 * The bathtub vortex's page against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the vessel, the speeds and the trick's
 * three outflows, every equation explained; the funnel 11.0 cm deep at the start,
 * 22.0 cm at twice the outflow and 5.5 cm at half; the outflow that takes it to
 * the floor, 18.2 L/min, and the air drawn down there; no funnel without a
 * swirl; the check cases' "Set it up" for Clemens and Duinmeijer's tank and for
 * Lautrup's example; and the preview.
 */
import { describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { DrainPage, DrainPreview } from "./drain-page";

const D = E.drain;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The play's line under the sliders: how deep the funnel reaches, or that air goes down. */
const status = () =>
  screen.getAllByRole("status").find((element) => element.textContent?.includes("funnel"))?.textContent;
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const scene = () => screen.findByRole("img", { name: D.view_scene });
const funnel = (s: string, v: string, turns: string) => fill(D.play.status.funnel, { s, v, turns });

describe("the bathtub vortex", () => {
  it("draws the vessel, the speeds and the trick, every equation explained, the funnel 11.0 cm deep", async () => {
    mockExperiments();
    renderWithProviders(<DrainPage />);
    await scene();
    expect(screen.getByRole("img", { name: D.view_chart })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: D.view_trick })).toBeInTheDocument();
    // Seven in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(14);
    expect(status()).toBe(funnel("11.0", "0.80", "33"));
    expect(screen.getByText(D.model.depth_numbers)).toBeInTheDocument();
    expect(screen.getByText(D.sweet.numbers)).toBeInTheDocument();
    for (const [q, s] of [
      ["2", "5.5"],
      ["4", "11.0"],
      ["8", "22.0"],
    ]) {
      expect(screen.getByText(fill(D.trick.curve, { q, s }))).toBeInTheDocument();
    }
  });

  it("twice the outflow makes the funnel twice as deep, half the outflow half as deep", async () => {
    mockExperiments();
    renderWithProviders(<DrainPage />);
    await scene();
    press(D.play.double);
    await waitFor(() => expect(status()).toBe(funnel("22.0", "1.13", "66")));
    press(D.play.half);
    press(D.play.half);
    await waitFor(() => expect(status()).toBe(funnel("5.5", "0.56", "17")));
  });

  it("takes the funnel to the floor at 18.2 L/min, where air is drawn down", async () => {
    mockExperiments();
    renderWithProviders(<DrainPage />);
    await scene();
    press(D.play.to_floor);
    await waitFor(() => expect(status()).toBe(fill(D.play.status.reaches, { q: "18.2" })));
    expect(screen.getByText(D.play.air)).toBeInTheDocument();
  });

  it("without a swirl there is no funnel, however much flows out", async () => {
    mockExperiments();
    renderWithProviders(<DrainPage />);
    await scene();
    setSlider(D.play.swirl, "0");
    await waitFor(() => expect(status()).toBe(D.play.status.still));
    expect(screen.getByRole("button", { name: D.play.to_floor })).toBeDisabled();
    expect(screen.getByText(D.play.never)).toBeInTheDocument();
  });

  it("sets up Clemens and Duinmeijer's tank and Lautrup's example", async () => {
    mockExperiments();
    renderWithProviders(<DrainPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[2]));
    await waitFor(() => expect(status()).toBe(funnel("36.5", "1.45", "47")));
    act(() => fireEvent.click(buttons[0]));
    await waitFor(() => expect(status()).toBe(funnel("2.8", "0.40", "10")));
  });

  it("previews the outflow turned up and down, no controls", async () => {
    mockExperiments();
    renderWithProviders(<DrainPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

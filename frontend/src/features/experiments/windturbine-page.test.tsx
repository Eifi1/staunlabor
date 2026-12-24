/**
 * The page on the wheel in the wind against a mocked engine whose answer is the
 * real engine's (`src/test/experiments.ts`): the views and every equation
 * explained; a wheel that brakes gently at first; the best braking by its
 * button; braked too hard and not at all; the reference machine standing in a
 * storm; the check cases' "Set it up"; and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { useTried } from "./tried";
import { WindturbinePage, WindturbinePreview } from "./windturbine-page";

const P = E.windturbine;
const S = P.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const status = () => screen.getAllByRole("status").map((element) => element.textContent);
const scene = () => screen.findByRole("img", { name: P.view_scene });

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

describe("the wheel in the wind", () => {
  it("draws the views, every equation explained, the wheel braking gently at first", async () => {
    renderWithProviders(<WindturbinePage />);
    await scene();
    for (const name of [P.view_chart, P.view_trick]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Four in the model, three in how it is computed, six check cases.
    expect(legends()).toHaveLength(13);
    expect(sliderText(P.play.rest)).toMatch(/^70\b/);
    expect(status().some((line) => line?.startsWith("Braked gently: 85% of the wind"))).toBe(true);
  });

  it("catches 59.3 % at its best, by the button, and less braked harder", async () => {
    renderWithProviders(<WindturbinePage />);
    await scene();
    const best = screen.getByRole("button", { name: P.play.best });
    act(() => fireEvent.click(best));
    await waitFor(() => expect(status()).toContain(fill(S.best, { through: "67", given: "89", caught: "59.3" })));
    expect(best).toBeDisabled();
    setSlider(P.play.rest, 12);
    await waitFor(() => expect(status()).toContain(fill(S.hard, { given: "99", round: "44", caught: "55.2" })));
    setSlider(P.play.rest, 100);
    await waitFor(() => expect(status()).toContain(S.free));
  });

  it("stops the reference turbine in a storm", async () => {
    renderWithProviders(<WindturbinePage />);
    await scene();
    expect(screen.queryByText(P.play.machine_off)).not.toBeInTheDocument();
    setSlider(P.play.wind, 28);
    await waitFor(() => expect(screen.getByText(P.play.machine_off)).toBeInTheDocument());
  });

  it("sets up the best braking and the storm of the check cases", async () => {
    renderWithProviders(<WindturbinePage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    await waitFor(() => expect(status()).toContain(fill(S.best, { through: "67", given: "89", caught: "59.3" })));
    act(() => fireEvent.click(buttons[2]));
    await waitFor(() => expect(sliderText(P.play.wind)).toMatch(/^25/));
  });

  it("previews the wheel at work, no controls", async () => {
    renderWithProviders(<WindturbinePreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

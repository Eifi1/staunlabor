/**
 * The conic sections' page against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the screen, the plan and the trick's
 * chart, every equation explained; the start's ellipse; "Parallel to the beam"
 * a parabola and "Straight across" a circle; the screen at 20° a hyperbola's
 * branch; the beam stopped at 120° with its distances to the foci and to the
 * directrix; the check cases' "Set it up"; and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { ConicsPage, ConicsPreview } from "./conics-page";
import { useTried } from "./tried";

const C = E.conics;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
/** The play's line under the views: which curve, and why. */
const status = () => screen.getAllByRole("status").find((element) => element.textContent?.includes("ε"))?.textContent;
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const ellipse = fill(C.play.status.ellipse, { beta: "60", alpha: "30", e: "0.577" });

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

describe("conic sections of light", () => {
  it("draws the screen, the plan and the trick, every equation explained, and starts with an ellipse", async () => {
    renderWithProviders(<ConicsPage />);
    expect(await screen.findByRole("img", { name: C.view_screen })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: C.view_plan })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: C.view_trick })).toBeInTheDocument();
    // Five in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(13);
    expect(status()).toBe(ellipse);
    expect(sliderText(C.play.tilt)).toMatch(/^60\.0\b/);
    expect(screen.getByText(C.model.kinds)).toBeInTheDocument();
    expect(screen.getByText(C.sweet.numbers)).toBeInTheDocument();
  });

  it("makes a parabola parallel to the beam and a circle straight across", async () => {
    renderWithProviders(<ConicsPage />);
    await screen.findByRole("img", { name: C.view_screen });
    press(C.play.parallel);
    await waitFor(() => expect(status()).toBe(fill(C.play.status.parabola, { alpha: "30" })));
    expect(sliderText(C.play.tilt)).toMatch(/^30\.0\b/);
    press(C.play.across);
    await waitFor(() => expect(status()).toBe(fill(C.play.status.circle, { r: "0.577" })));
  });

  it("turned flatter than the beam, shows a hyperbola's branch the beam meets 71.7 % of its turn", async () => {
    renderWithProviders(<ConicsPage />);
    await screen.findByRole("img", { name: C.view_screen });
    act(() => setSlider(C.play.tilt, "20"));
    await waitFor(() =>
      expect(status()).toBe(fill(C.play.status.hyperbola, { beta: "20", alpha: "30", e: "1.085", share: "71.7" })),
    );
  });

  it("stops the beam at 120°: together 1.5 m to the foci, ε times the way to the directrix", async () => {
    renderWithProviders(<ConicsPage />);
    await screen.findByRole("img", { name: C.view_screen });
    act(() => setSlider(C.play.turn, "120"));
    const sum = fill(C.play.spot.sum, { d1: "0.441", d2: "1.059", focal: "1.500" });
    expect(await screen.findByText(sum)).toBeInTheDocument();
    pick(C.play.shows.directrix);
    const line = fill(C.play.spot.directrix, { d1: "0.441", dl: "0.763", ratio: "0.577" });
    expect(await screen.findByText(line)).toBeInTheDocument();
  });

  it("sets up the hyperbola's case: 2a = 2.227 m between the distances to its foci", async () => {
    renderWithProviders(<ConicsPage />);
    await screen.findByRole("img", { name: C.view_screen });
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[5]));
    await waitFor(() =>
      expect(status()).toBe(fill(C.play.status.hyperbola, { beta: "20", alpha: "30", e: "1.085", share: "71.7" })),
    );
    const difference = fill(C.play.spot.difference, { d1: "0.292", d2: "2.519", focal: "2.227" });
    expect(await screen.findByText(difference)).toBeInTheDocument();
    act(() => fireEvent.click(buttons[1]));
    await waitFor(() => expect(status()).toBe(ellipse));
  });

  it("previews the screen with the beam circling, no controls", async () => {
    renderWithProviders(<ConicsPreview paused />);
    expect(await screen.findByRole("img", { name: C.view_screen })).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

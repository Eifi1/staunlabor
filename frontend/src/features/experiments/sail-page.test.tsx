/**
 * The page on the boat against the wind against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the views and every equation explained; the start; the best course
 * and the best sail by their buttons; too near the wind, too loose, too tight and with the wind;
 * the ice yacht faster than the wind; the check cases' "Set it up"; and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { SailPage, SailPreview } from "./sail-page";
import { onward } from "./sail-views";
import { useTried } from "./tried";

const P = E.sail;
const S = P.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const status = () => screen.getAllByRole("status").map((element) => element.textContent);
const scene = () => screen.findByRole("img", { name: P.view_scene });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

describe("the boat against the wind", () => {
  it("draws the views, every equation explained, the boat on its way at first", async () => {
    renderWithProviders(<SailPage />);
    await scene();
    for (const name of [P.view_chart, P.view_trick]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Five in the model, three in how it is computed, six check cases.
    expect(legends()).toHaveLength(14);
    expect(sliderText(P.play.course)).toMatch(/^60\b/);
    expect(status()).toContain(fill(S.nearer, { speed: "3.3", gain: "1.7", time: "180" }));
  });

  it("finds the best sail and the best course by their buttons", async () => {
    renderWithProviders(<SailPage />);
    await scene();
    press(P.play.best_sail);
    await waitFor(() => expect(status()).toContain(fill(S.nearer, { speed: "3.4", gain: "1.7", time: "176" })));
    press(P.play.best_course);
    await waitFor(() => expect(status()).toContain(fill(S.nearer, { speed: "2.9", gain: "2.2", time: "138" })));
    expect(sliderText(P.play.course)).toMatch(/^42\b/);
  });

  it("says when the boat is too near the wind, its sail too loose or too tight, and when it goes away", async () => {
    renderWithProviders(<SailPage />);
    await scene();
    setSlider(P.play.boom, 60);
    await waitFor(() => expect(status()).toContain(S.flutters));
    setSlider(P.play.boom, 0);
    await waitFor(() => expect(status()).toContain(fill(S.stalled, { speed: "2.5", gain: "1.2" })));
    setSlider(P.play.course, 20);
    await waitFor(() => expect(status()).toContain(S.no_way));
    setSlider(P.play.course, 180);
    setSlider(P.play.boom, 88);
    await waitFor(() => expect(status()).toContain(fill(S.away, { speed: "2.5", times: "0.5" })));
  });

  it("goes three times as fast as the wind on the ice", async () => {
    renderWithProviders(<SailPage />);
    await scene();
    act(() => fireEvent.click(screen.getByRole("radio", { name: P.play.crafts.iceboat })));
    press(P.play.best_course);
    await waitFor(() => expect(status()).toContain(fill(S.faster, { times: "3.2", speed: "16.0", time: "30" })));
  });

  it("sets up the check cases", async () => {
    renderWithProviders(<SailPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[4]));
    await waitFor(() => expect(sliderText(P.play.course)).toMatch(/^140/));
    expect(status()).toContain(fill(S.away, { speed: "16.9", times: "3.8" }));
  });

  it("sails to the buoy, lies there and starts over; across the wind it goes to and fro", () => {
    expect(onward(0, 1, 2.5, 0)).toBeCloseTo(20 / 300);
    expect(onward(0.99, 10, 3, 42)).toBe(1);
    expect(onward(1, 0.75, 3, 42)).toBeCloseTo(1.5);
    expect(onward(1.9, 0.75, 3, 42)).toBe(0);
    expect(onward(0, 1, 3, 90)).toBeCloseTo(0.1);
    expect(onward(1, 0.01, 3, 90)).toBe(0);
  });

  it("previews the zigzag, no controls", async () => {
    renderWithProviders(<SailPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

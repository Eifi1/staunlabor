/**
 * The page "How far is a star?" against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the sky, the scale and the trick's chart,
 * every equation explained; the year's three photographs and 61 Cygni's 11.4
 * light-years; the naked eye that sees nothing of it; the wrong day; a star moved
 * by hand; the check cases' "Set it up"; and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { ParallaxPage, ParallaxPreview } from "./parallax-page";

const M = E.parallax;
const P = M.play;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The play's line under the controls. */
const status = () =>
  screen.getAllByRole("status").find((element) => element.className.includes("text-primary"))?.textContent;
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const choose = (star: string) =>
  act(() => fireEvent.change(screen.getByRole("combobox", { name: P.star }), { target: { value: star } }));
const sky = () => screen.findByRole("img", { name: M.view_sky });
/** The year turned to its end by hand: all three photographs taken. */
const yearDone = async () => {
  await sky();
  setSlider(P.months, "12");
};
const CYGNI = { swing: "0.572", read: "0.286", ly: "11.4" };

beforeEach(() => mockExperiments());

describe("how far is a star", () => {
  it("draws the sky, the scale and the chart, every equation explained, and starts with the first photograph", async () => {
    renderWithProviders(<ParallaxPage />);
    await sky();
    expect(screen.getByRole("img", { name: M.view_reach })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: M.view_chart })).toBeInTheDocument();
    // Six in the model, three in how it is computed, six check cases.
    expect(legends()).toHaveLength(15);
    expect(status()).toMatch(/^Photograph 1 was taken on (27 May|May 27)/);
    expect(screen.getByText(M.model.ellipse_numbers)).toBeInTheDocument();
    expect(screen.getByText(M.sweet.numbers)).toBeInTheDocument();
  });

  it("finds 61 Cygni's own motion in two photographs, and its 11.4 light-years in three", async () => {
    renderWithProviders(<ParallaxPage />);
    await sky();
    setSlider(P.months, "7");
    await waitFor(() => expect(status()).toBe(fill(P.status.second, { jump: "2.08" })));
    setSlider(P.months, "12");
    const told = fill(P.status.found, { ...CYGNI, error: "0.02", low: "10.7", high: "12.3" });
    await waitFor(() => expect(status()).toBe(told));
    pick(M.instruments.gaia);
    await waitFor(() => expect(status()).toContain("between 11.4 and 11.4"));
  });

  it("the naked eye sees nothing of it and knows only a least distance", async () => {
    renderWithProviders(<ParallaxPage />);
    await yearDone();
    pick(M.instruments.eye);
    const told = fill(P.status.lost, { swing: CYGNI.swing, error: "30", low: "0.108" });
    await waitFor(() => expect(status()).toBe(told));
    expect(screen.getByText(P.no_most)).toBeInTheDocument();
  });

  it("shows 79 % of the jump a quarter of a year off the best day, and Regulus none", async () => {
    renderWithProviders(<ParallaxPage />);
    await yearDone();
    const day = screen.getByRole("slider", { name: /^First photograph:/ });
    act(() => fireEvent.change(day, { target: { value: "238" } }));
    await waitFor(() => expect(status()).toMatch(/only 79 % of the full jump/));
    choose("regulus");
    await waitFor(() => expect(status()).toContain("79.3 light-years"));
    act(() =>
      fireEvent.change(screen.getByRole("slider", { name: /^First photograph:/ }), { target: { value: "49" } }),
    );
    await waitFor(() => expect(status()).toMatch(/^On these days there is nothing to see/));
  });

  it("a star moved by hand is the reader's own, its jump and drift in the same proportion", async () => {
    renderWithProviders(<ParallaxPage />);
    await yearDone();
    expect(screen.queryByRole("option", { name: M.stars.own })).not.toBeInTheDocument();
    setSlider(P.latitude, "90");
    await waitFor(() => expect(screen.getByRole("combobox", { name: P.star })).toHaveValue("own"));
    expect(status()).toContain("11.4 light-years");
    act(() => fireEvent.click(screen.getByRole("radio", { name: P.eyepiece_still })));
    expect(screen.getByText(M.scene.still)).toBeInTheDocument();
  });

  it("sets up Bessel's angle and Hipparcos on Vega", async () => {
    renderWithProviders(<ParallaxPage />);
    await sky();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    await waitFor(() => expect(status()).toContain("10.4 light-years"));
    act(() => fireEvent.click(buttons[4]));
    await waitFor(() => expect(status()).toContain("0.13″: 25 light-years"));
    expect(screen.getByRole("combobox", { name: P.star })).toHaveValue("vega");
  });

  it("previews the star's year, no controls", async () => {
    renderWithProviders(<ParallaxPreview paused />);
    expect(await sky()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

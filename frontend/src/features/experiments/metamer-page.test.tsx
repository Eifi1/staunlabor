/**
 * The page of yellow without yellow against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`):
 * the drawings, every equation explained; the two halves apart at first and one after the button; an eye without M cones;
 * pure light outside the triangle, near enough to it and a lamp's own; the dark screen; the check cases' "Set it up"; the
 * preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { MetamerPage, MetamerPreview } from "./metamer-page";

const X = E.metamer;
const P = X.play;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const told = (line: string) => screen.findByText(line);
const choose = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const match = () => act(() => fireEvent.click(screen.getByRole("button", { name: P.settle })));
const scene = () => screen.findByRole("img", { name: X.view_scene });
/** The three channels one half of the thing is filled with. */
const ink = (view: HTMLElement, half: string) =>
  (view.querySelector(`[data-half="${half}"]`)?.getAttribute("fill")?.match(/\d+/g) ?? []).map(Number);

beforeEach(() => mockExperiments());

describe("yellow without yellow", () => {
  it("draws the halves, the cones, the wavelengths and the chart, every equation explained, apart at first", async () => {
    renderWithProviders(<MetamerPage />);
    const view = await scene();
    for (const name of [X.view_cones, X.view_spectra, X.view_gamut]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // Two in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(10);
    expect(await told(fill(P.status.apart, { cone: "S", wanted: "7.0", mixed: "29.7" }))).toBeInTheDocument();
    expect(ink(view, "mixed")).not.toEqual(ink(view, "wanted"));
  });

  it("makes both halves one with the button, at 58, 47.5 and 6 per cent", async () => {
    renderWithProviders(<MetamerPage />);
    const view = await scene();
    match();
    expect(await told(P.status.alike)).toBeInTheDocument();
    expect(sliderText(P.sliders.red)).toMatch(/^58\.0/);
    expect(sliderText(P.sliders.green)).toMatch(/^47\.5/);
    expect(sliderText(P.sliders.blue)).toMatch(/^6\.0/);
    const [wanted, mixed] = [ink(view, "wanted"), ink(view, "mixed")];
    wanted.forEach((channel, k) => expect(Math.abs(channel - mixed[k])).toBeLessThanOrEqual(4));
  });

  it("matches the lemon with green light for an eye without M cones, and says who sees the difference", async () => {
    renderWithProviders(<MetamerPage />);
    await scene();
    choose(P.eyes.no_m);
    match();
    expect(await told(fill(P.status.two, { eye: P.eyes.no_m, apart: "26.6" }))).toBeInTheDocument();
    expect(sliderText(P.sliders.red)).toMatch(/^0\.0/);
    expect(sliderText(P.sliders.green)).toMatch(/^95\.0/);
    // Two lamps are too dark for the white cloth: three, right for every eye.
    choose(P.targets.white);
    match();
    expect(await told(fill(P.status.two_same, { eye: P.eyes.no_m }))).toBeInTheDocument();
  });

  it("says what pure light would need, when it is near enough and when a lamp has it itself", async () => {
    renderWithProviders(<MetamerPage />);
    await scene();
    setSlider(P.nm, "500");
    expect(screen.getByRole("radio", { name: P.targets.pure })).toBeChecked();
    match();
    const beyond = { nm: "500", lamp: P.lamps.red, level: "-27.0", cone: "L", apart: "11.9" };
    // The minus as the site writes it, whichever sign that is.
    const line = fill(P.status.beyond, beyond).replace("-27.0", "[-−]27\\.0").replace(/[.]$/, "\\.");
    expect(await screen.findByText(new RegExp(`^${line}`))).toBeInTheDocument();
    setSlider(P.nm, "589");
    match();
    expect(await told(fill(P.status.pure, { nm: "589" }))).toBeInTheDocument();
    setSlider(P.nm, "630");
    match();
    expect(await told(fill(P.status.lamp, { nm: "630" }))).toBeInTheDocument();
  });

  it("tells a dark screen from a wrong mixture", async () => {
    renderWithProviders(<MetamerPage />);
    await scene();
    for (const lamp of [P.sliders.red, P.sliders.green, P.sliders.blue]) setSlider(lamp, "0");
    expect(await told(P.status.dark)).toBeInTheDocument();
  });

  it("sets a check case up, its light and its lamps", async () => {
    renderWithProviders(<MetamerPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[5]));
    await waitFor(() => expect(screen.getByRole("radio", { name: P.targets.pure })).toBeChecked());
    expect(sliderText(P.nm)).toMatch(/^500\b/);
    expect(sliderText(P.sliders.green)).toMatch(/^80\.0/);
  });

  it("previews the two halves without a control", async () => {
    renderWithProviders(<MetamerPreview paused />);
    const view = await scene();
    expect(view.querySelectorAll("[data-half]")).toHaveLength(2);
    expect(screen.queryAllByRole("button")).toHaveLength(0);
  });
});

/**
 * The page of the lamp that takes all colours against a mocked engine whose answer is the
 * real engine's (`src/test/experiments.ts`): the drawings, every equation explained, the
 * sodium lamp at first; daylight, the candle and the twin; the eye used to the lamp, for
 * which everything is grey; the reader's own lamp, narrow and wide; the check cases' "Set it
 * up"; the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { SodiumPage, SodiumPreview } from "./sodium-page";

const X = E.sodium;
const P = X.play;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const told = (line: string) => screen.findByText(line);
const choose = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const scene = () => screen.findByRole("img", { name: X.view_scene });
/** The three channels a thing of the scene is filled with. */
const ink = (view: HTMLElement, part: string) =>
  (view.querySelector(`[data-part="${part}"]`)?.getAttribute("fill")?.match(/\d+/g) ?? []).map(Number);

beforeEach(() => mockExperiments());

describe("the lamp that takes all colours", () => {
  it("draws the table, the lamp's light and the trick, every equation explained, under sodium at first", async () => {
    renderWithProviders(<SodiumPage />);
    const view = await scene();
    expect(screen.getByRole("img", { name: X.view_curve })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_twin })).toBeInTheDocument();
    // Two in the model, three in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    expect(await told(fill(P.status.sodium, { red: "11", green: "16" }))).toBeInTheDocument();
    // Red and green are the same yellow, the green one brighter.
    const [red, green] = [ink(view, "red"), ink(view, "green")];
    expect(red[2]).toBe(0);
    expect(green[2]).toBe(0);
    expect(green[0]).toBeGreaterThan(red[0]);
  });

  it("shows every thing as a grey to an eye used to the sodium lamp", async () => {
    renderWithProviders(<SodiumPage />);
    const view = await scene();
    choose(P.eyes.used);
    for (const part of ["red", "green", "blue", "orange"]) {
      const three = ink(view, part);
      expect(Math.max(...three) - Math.min(...three)).toBeLessThanOrEqual(1);
    }
  });

  it("brings the colours back by day, by candle, under the LED and the red under the twin", async () => {
    renderWithProviders(<SodiumPage />);
    const view = await scene();
    choose(P.lamps.day);
    expect(await told(P.status.day)).toBeInTheDocument();
    expect(ink(view, "red")[0]).toBeGreaterThan(3 * ink(view, "red")[1]);
    choose(P.lamps.led);
    expect(await told(fill(P.status.led, { left: "101" }))).toBeInTheDocument();
    choose(P.lamps.candle);
    expect(await told(fill(P.status.candle, { left: "95" }))).toBeInTheDocument();
    choose(P.lamps.twin);
    expect(await told(P.status.twin)).toBeInTheDocument();
    expect(ink(view, "red")[0]).toBeGreaterThan(2 * ink(view, "red")[1]);
  });

  it("builds the reader's own lamp: narrow it takes the colours, wide it gives them back", async () => {
    renderWithProviders(<SodiumPage />);
    await scene();
    setSlider(P.centre, "640");
    expect(await told(fill(P.status.single, { red: "65", green: "8" }))).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: P.lamps.own })).toBeChecked();
    setSlider(P.centre, "589");
    setSlider(P.width, "100");
    expect(await told(fill(P.status.band, { left: "36" }))).toBeInTheDocument();
    // Round blue the measure passes daylight's, and the line says why.
    setSlider(P.centre, "480");
    expect(await told(fill(P.status.vivid, { left: "113" }))).toBeInTheDocument();
    setSlider(P.centre, "589");
    // Between green's side and red's both shirts throw back the same share.
    setSlider(P.width, "1");
    setSlider(P.centre, "595");
    expect(await told(fill(P.status.equal, { red: "14" }))).toBeInTheDocument();
  });

  it("sets a check case up, its lamp and its thing", async () => {
    renderWithProviders(<SodiumPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[5]));
    await waitFor(() => expect(screen.getByRole("radio", { name: P.lamps.led })).toBeChecked());
    expect(screen.getByRole("radio", { name: P.things.white })).toBeChecked();
    expect(sliderText(P.width)).toMatch(/^1\b/);
  });

  it("previews both lights side by side, without a control", async () => {
    renderWithProviders(<SodiumPreview paused />);
    const view = await scene();
    expect(view.querySelectorAll('[data-part="red"]')).toHaveLength(2);
    expect(screen.queryAllByRole("button")).toHaveLength(0);
  });
});

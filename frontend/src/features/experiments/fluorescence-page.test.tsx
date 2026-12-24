/**
 * The page on the shirt that shines brighter than white against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; what the black light, green and red do;
 * the pink's edge, where many quanta are bluer than the lamp; the lamp running; the check cases' "Set it up"; the
 * preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { FluorescencePage, FluorescencePreview } from "./fluorescence-page";
import type { Thing } from "./simulate/fluorescence";

const X = E.fluorescence;
const P = X.play;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const told = (...lines: string[]) => screen.findByText(lines.join(" "));
const choose = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const room = () => screen.findByRole("img", { name: X.view_scene });
const glows = (thing: Thing, back: string) =>
  fill(P.status.glows, { name: P.things[thing], colour: P.colours[thing], back });
const dark = (thing: Thing, nm: string, taken: string) => fill(P.status.dark, { name: P.things[thing], nm, taken });
const poorer = (loss: string) => fill(P.status.poorer, { loss });

beforeEach(() => mockExperiments());

describe("the shirt that shines brighter than white", () => {
  it("draws the room, the spectra, the quantum's way and the shirt by day, every equation explained", async () => {
    renderWithProviders(<FluorescencePage />);
    await room();
    for (const name of [X.view_spectrum, X.view_levels, X.view_shirt])
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Three in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    expect(await told(glows("tonic", "54"), poorer("0.73"))).toBeInTheDocument();
    expect(screen.getByText(X.scene.unseen)).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: P.things.tonic })).toBeChecked();
    expect(screen.getByRole("radio", { name: P.lamps.nm365 })).toBeChecked();
  });

  it("lights neither shirt nor tonic water with green, and nothing with red", async () => {
    renderWithProviders(<FluorescencePage />);
    const view = await room();
    choose(P.lamps.nm532);
    expect(await told(dark("tonic", "532", "0"))).toBeInTheDocument();
    expect(screen.queryByText(X.scene.unseen)).not.toBeInTheDocument();
    expect(screen.getAllByText(P.dark_note).length).toBeGreaterThan(0);
    const pink = () => view.querySelector('[data-glow="pink"]')?.getAttribute("stroke");
    const lit = pink();
    choose(P.things.pink);
    expect(screen.getByText(new RegExp(`^${P.things.pink}: of 100`))).toBeInTheDocument();
    choose(P.lamps.nm630);
    expect(screen.getByText(new RegExp(`^${P.things.pink}: light of 630`))).toBeInTheDocument();
    expect(pink()).not.toBe(lit);
  });

  it("says when many quanta come out bluer than the lamp", async () => {
    renderWithProviders(<FluorescencePage />);
    await room();
    choose(P.things.pink);
    setSlider(P.wavelength, 575);
    const status = await screen.findByText(new RegExp(`^${P.things.pink}: of 100`));
    expect(status).toHaveTextContent(P.status.even);
    expect(status).toHaveTextContent(fill(P.status.bluer, { share: "53" }));
  });

  it("runs the lamp through the colours from the start, until the reader chooses one", async () => {
    renderWithProviders(<FluorescencePage />);
    await room();
    act(() => fireEvent.click(screen.getByRole("button", { name: /restart/i })));
    await waitFor(() => expect(sliderText(P.wavelength)).toMatch(/^3[0-4]\d\b/), { timeout: 60_000 });
    choose(P.lamps.nm450);
    await act(() => new Promise((done) => setTimeout(done, 80)));
    expect(sliderText(P.wavelength)).toMatch(/^450\b/);
  }, 180_000);

  it("sets a check case up, its thing and its lamp", async () => {
    renderWithProviders(<FluorescencePage />);
    await room();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[4]));
    await waitFor(() => expect(sliderText(P.wavelength)).toMatch(/^500\b/));
    expect(screen.getByRole("radio", { name: P.things.yellow })).toBeChecked();
    expect(await told(glows("yellow", "97"), poorer("0.25"))).toBeInTheDocument();
  });

  it("previews the room under the black light, without a control", async () => {
    renderWithProviders(<FluorescencePreview paused />);
    expect(await room()).toBeInTheDocument();
    expect(screen.queryAllByRole("button")).toHaveLength(0);
  });
});

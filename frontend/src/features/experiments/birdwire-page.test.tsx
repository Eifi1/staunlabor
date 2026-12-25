/**
 * The page of the bird on the wire against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`):
 * the drawings, every equation explained; millivolts between the feet at the start; a second contact to the mast and to the
 * other conductor; a thinner conductor that carries less; a check case's "Set it up"; the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { BirdwirePage, BirdwirePreview } from "./birdwire-page";

const X = E.birdwire;
const P = X.play;
/** The words with their values, the no-break spaces as plain ones: so the search by text reads the page's. */
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values)
    .reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line)
    .replaceAll("\u00a0", " ");
/** A quantity as the page writes it, its space a non-breaking one; the DOM queries below read a plain one. */
const alone = (feet: string, amps: string, charge: string) => fill(P.status.wire, { feet, amps, charge });
const across = (volts: string, amps: string) => fill(P.status.across, { volts, amps });
const cramp = fill(P.status.cramp, { breath: "6.3 mA", cramp: "9 mA" });
const scene = () => screen.findByRole("img", { name: X.view_scene });
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));

beforeEach(() => {
  mockExperiments();
});

describe("the bird on the wire", () => {
  it("draws the bird and the bars, every equation explained, with millivolts between the feet", async () => {
    renderWithProviders(<BirdwirePage />);
    await scene();
    expect(screen.getByRole("img", { name: X.view_volts })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_amps })).toBeInTheDocument();
    // Three in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(10);
    expect(screen.getByText(alone("3.81 mV", "85.7 nA", "40.4 µA"))).toBeInTheDocument();
    expect(screen.queryByTestId("birdwire-way")).not.toBeInTheDocument();
  });

  it("draws a way through the bird once it touches the mast, and another to the next conductor", async () => {
    renderWithProviders(<BirdwirePage />);
    await scene();
    pick(P.touch_earth);
    expect(await screen.findByText(`${across("11.5 kV", "260 mA")} ${cramp}`)).toBeInTheDocument();
    expect(screen.getByTestId("birdwire-way")).toBeInTheDocument();
    pick(P.touch_other);
    expect(await screen.findByText(`${across("20.0 kV", "450 mA")} ${cramp}`)).toBeInTheDocument();
  });

  it("has no voltage between the feet without a current in the wire", async () => {
    renderWithProviders(<BirdwirePage />);
    await scene();
    setSlider(P.current, "0");
    expect(await screen.findByText(alone("0 V", "0 A", "40.4 µA"))).toBeInTheDocument();
  });

  it("lets the thin conductor carry no more than it may", async () => {
    renderWithProviders(<BirdwirePage />);
    await scene();
    setSlider(P.current, "300");
    act(() => fireEvent.click(screen.getByRole("radio", { name: /^8\s?mm$/ })));
    expect(sliderText(P.current)).toMatch(/^185\b/);
  });

  it("sets a check case up: the eagle at 500 volts", async () => {
    renderWithProviders(<BirdwirePage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[4]));
    expect(await screen.findByText(`${across("500 V", "11.3 mA")} ${cramp}`)).toBeInTheDocument();
  });

  it("previews the bird at rest, no controls", async () => {
    renderWithProviders(<BirdwirePreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

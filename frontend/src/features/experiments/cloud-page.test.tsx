/**
 * The cloud chamber's page against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the plate from above, the chamber cut
 * through and the trick's chart, every equation explained; the first run's
 * minute, 359 muons against 400 ± 20; time dilation switched off, one muon in
 * 23 years; a plate too warm, the chamber blind; Frisch and Smith's descent
 * and the first minute set up by their cases; and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { CloudPage, CloudPreview } from "./cloud-page";
import { FADE_S } from "./cloud-views";
import { useTried } from "./tried";

const C = E.cloud;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
/** The play's line under the controls: the count, or why the chamber shows no muons. */
const status = () =>
  screen.getAllByRole("status").find((element) => element.textContent?.match(/muon|plate/))?.textContent;
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const expected = { mean: "400", spread: "20" };

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

describe("the cloud chamber", () => {
  it("draws the plate, the chamber cut through and the trick, every equation explained", async () => {
    renderWithProviders(<CloudPage />);
    expect(await screen.findByRole("img", { name: C.view_top })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: C.view_side })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: C.view_trick })).toBeInTheDocument();
    // Seven in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(15);
    expect(status()).toBe(fill(C.play.status.counting, { n: "0", seconds: "0", ...expected }));
    expect(screen.getByText(C.model.vapour)).toBeInTheDocument();
    // From 15 km with 4 GeV at the ground: 50.0 µs below, 1.07 µs on the muon's clock.
    expect(
      screen.getByText(
        fill(C.sweet.numbers, {
          km: "15.0",
          gev: "4.00",
          lab: "50.0",
          proper: "1.07",
          share: "61",
          without: "1.3 · 10⁻¹⁰",
        }),
      ),
    ).toBeInTheDocument();
    // The curve's latent heat at 25 °C, from the port.
    expect(screen.getByText(fill(C.computed.clapeyron, { heat: "43.4" }))).toBeInTheDocument();
    // A track stays 1.5 s, as the prose says.
    expect(FADE_S).toBe(1.5);
  });

  it("counts 359 muons in the first run's first minute, against 400 ± 20", async () => {
    renderWithProviders(<CloudPage />);
    const plate = await screen.findByRole("img", { name: C.view_top });
    press(C.play.minute);
    await waitFor(() => expect(status()).toBe(fill(C.play.status.minute, { n: "359", ...expected })));
    // The tracks of the last moment and a half stand on the plate.
    expect(plate.querySelectorAll("line").length).toBeGreaterThan(1);
  });

  it("without time dilation would see a muon once in 23 years", async () => {
    renderWithProviders(<CloudPage />);
    await screen.findByRole("img", { name: C.view_top });
    act(() => fireEvent.click(screen.getByRole("radio", { name: C.play.dilation_off })));
    await waitFor(() => expect(status()).toBe(fill(C.play.status.without, { years: "23" })));
  });

  it("goes blind with the plate at −20 °C", async () => {
    renderWithProviders(<CloudPage />);
    await screen.findByRole("img", { name: C.view_top });
    setSlider(C.play.plate, "-20");
    await waitFor(() => expect(status()).toBe(fill(C.play.status.blind, { threshold: "3.0" })));
  });

  it("sets up Frisch and Smith's descent and the first minute", async () => {
    renderWithProviders(<CloudPage />);
    await screen.findByRole("img", { name: C.view_top });
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[2]));
    // From 1917 m, 0.9952 c down to 0.9889 c: 6.4 µs below, 0.77 µs on the muon's clock, 70 % arrive.
    const frisch = fill(C.sweet.numbers, {
      km: "1.9",
      gev: "0.71",
      lab: "6.4",
      proper: "0.77",
      share: "70",
      without: "5.3 · 10⁻²",
    });
    expect(await screen.findByText(frisch)).toBeInTheDocument();
    act(() => fireEvent.click(buttons[0]));
    await waitFor(() => expect(status()).toBe(fill(C.play.status.minute, { n: "359", ...expected })));
  });

  it("previews the plate, no controls", async () => {
    renderWithProviders(<CloudPreview paused />);
    expect(await screen.findByRole("img", { name: C.view_top })).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

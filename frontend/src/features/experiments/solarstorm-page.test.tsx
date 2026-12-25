/**
 * The page of the storm that cuts the power against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; 51.6 A in each conductor at the start; a ground on
 * which no line is long enough; a line too short; a check case's "Set it up"; the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { SolarstormPage, SolarstormPreview } from "./solarstorm-page";

const X = E.solarstorm;
const P = X.play;
const S = P.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The status line as the page writes it, its non-breaking spaces read as plain ones by the DOM queries. */
const says = (field: string, amps: string, level: string) => `${fill(S.peak, { field, amps })} ${level}`;
const over = fill(S.over, { mark: "17 A" });
const under = fill(S.under, { mark: "17 A" });
/** Types a value into a slider's number, whose name carries the unit: the ground's track is logarithmic. */
const type = (name: string, value: string) => {
  const box = screen.getByRole("textbox", { name });
  act(() => fireEvent.change(box, { target: { value } }));
  act(() => fireEvent.blur(box));
};
const scene = () => screen.findByRole("img", { name: X.view_scene });

beforeEach(() => {
  mockExperiments();
});

describe("the storm that cuts the power", () => {
  it("draws the line, the curve and the 90 seconds, every equation explained, the transformers saturated", async () => {
    renderWithProviders(<SolarstormPage />);
    await scene();
    expect(screen.getByRole("img", { name: X.view_chart })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_trips })).toBeInTheDocument();
    // Two in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(9);
    expect(screen.getByText(says("1.29 V/km", "51.6 A", over))).toBeInTheDocument();
  });

  it("finds no line long enough over ground that conducts well", async () => {
    renderWithProviders(<SolarstormPage />);
    await scene();
    type(`${P.ground} (Ω·m)`, "100");
    const never = fill(S.never, { endless: "9.9 A", mark: "17 A" });
    expect(await screen.findByText(says("0.13 V/km", "5.2 A", never))).toBeInTheDocument();
  });

  it("takes up less on a short line, and names a longer one", async () => {
    renderWithProviders(<SolarstormPage />);
    await scene();
    type(`${P.length} (km)`, "10");
    expect(await screen.findByText(says("1.29 V/km", "3.5 A", under))).toBeInTheDocument();
  });

  it("lets a 230 kV line take up a third as much", async () => {
    renderWithProviders(<SolarstormPage />);
    await scene();
    act(() => fireEvent.click(screen.getByRole("radio", { name: /^230\s?kV$/ })));
    expect(await screen.findByText(says("1.29 V/km", "19.3 A", over))).toBeInTheDocument();
  });

  it("sets a check case up: a 500 kV line over 200 km", async () => {
    renderWithProviders(<SolarstormPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    expect(await screen.findByText(says("1.29 V/km", "27.5 A", over))).toBeInTheDocument();
    expect(sliderText(P.length)).toMatch(/^200\b/);
    expect(screen.getByRole("radio", { name: /^500\s?kV$/ })).toBeChecked();
  });

  it("previews the swing at the current's peak, no controls", async () => {
    renderWithProviders(<SolarstormPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.getByText(fill(X.scene.line, { value: "155 A" }))).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

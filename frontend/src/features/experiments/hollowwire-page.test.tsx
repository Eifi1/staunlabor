/**
 * The drilled bar's page against the engine's defaults (`src/test/experiments.ts`): the bars and the chart, every equation explained; every
 * sentence of the status line at a setting that gives it; the check cases' "Set it up"; and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { HollowwirePage, HollowwirePreview } from "./hollowwire-page";

const X = E.hollowwire;
const S = X.play.status;
const plain = (text: string | null | undefined) => (text ?? "").replaceAll("\u00a0", " ");
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The line beside the drawing: the kit's tiles have empty status regions of their own, so it is found by its words. */
const lines = () => screen.getAllByRole("status").map((element) => plain(element.textContent));
const says = (line: string, values: Record<string, string> = {}) =>
  waitFor(() => expect(lines()).toContain(plain(fill(line, values))));
const bars = () => screen.findByRole("img", { name: X.view_bars });
const press = (name: string) => fireEvent.click(screen.getByRole("button", { name: plain(name) }));

beforeEach(() => {
  mockExperiments();
});

describe("the current that runs on the outside", () => {
  it("draws both bars and the chart, every equation explained, and starts with a solid bar", async () => {
    renderWithProviders(<HollowwirePage />);
    expect(await bars()).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_chart })).toBeInTheDocument();
    // Two in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(10);
    await says(S.solid_less, { middle: "32" });
  });

  it("tells what the hole costs at 50 Hz: less than nothing, a little, much", async () => {
    renderWithProviders(<HollowwirePage />);
    await bars();
    setSlider(X.play.hole_pct, "40");
    await says(S.falls, { saved: "16", change: "3.7" });
    setSlider(X.play.hole_pct, "60");
    await says(S.cheap, { saved: "36", change: "5.3", steady: "56" });
    setSlider(X.play.diameter_mm, "20");
    setSlider(X.play.hole_pct, "40");
    await says(S.dear, { saved: "16", change: "17", steady: "19" });
  });

  it("empties the middle at the hob's frequency, and a hole changes nothing", async () => {
    renderWithProviders(<HollowwirePage />);
    await bars();
    press(X.play.presets.hob);
    await says(S.solid_empty);
    setSlider(X.play.hole_pct, "90");
    await says(S.same, { saved: "81" });
  });

  it("uses a thin bar to its middle", async () => {
    renderWithProviders(<HollowwirePage />);
    await bars();
    setSlider(X.play.diameter_mm, "5");
    await says(S.solid_even, { middle: "100" });
  });

  it("sets up the slow current of the last check case", async () => {
    renderWithProviders(<HollowwirePage />);
    await bars();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[5]));
    await says(S.dear, { saved: "25", change: "33", steady: "33" });
    expect(sliderText(X.play.diameter_mm)).toMatch(/^10/);
  });

  it("previews the bars, no controls", async () => {
    renderWithProviders(<HollowwirePreview paused />);
    expect(await bars()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

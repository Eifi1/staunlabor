/**
 * The cooler's page against the engine's defaults (`src/test/experiments.ts`): the comb and the chart, every equation explained; every sentence of
 * the status line at a setting that gives it; the check cases' "Set it up"; and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { CoolingfinsPage, CoolingfinsPreview } from "./coolingfins-page";

const X = E.coolingfins;
const S = X.play.status;
const plain = (text: string | null | undefined) => (text ?? "").replaceAll("\u00a0", " ");
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The line beside the drawing: the kit's tiles have empty status regions of their own, so it is found by its words. */
const lines = () => screen.getAllByRole("status").map((element) => plain(element.textContent));
const says = (line: string, values: Record<string, string>) =>
  waitFor(() => expect(lines()).toContain(plain(fill(line, values))));
const comb = () => screen.findByRole("img", { name: X.view_comb });

beforeEach(() => {
  mockExperiments();
});

describe("the fins that cool the processor", () => {
  it("draws the comb and the chart, every equation explained, and starts with too few fins", async () => {
    renderWithProviders(<CoolingfinsPage />);
    expect(await comb()).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_chart })).toBeInTheDocument();
    // Two in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(10);
    await says(S.few, { fins: "8", plate: "101", flow: "2.7" });
  });

  it("tells a good number of fins from too many", async () => {
    renderWithProviders(<CoolingfinsPage />);
    await comb();
    setSlider(X.play.fins, "20");
    await says(S.good, { fins: "20", plate: "58" });
    setSlider(X.play.fins, "40");
    await says(S.many, { fins: "40", plate: "144", gap: "0.26", flow: "0.46" });
  });

  it("lets a steady wind blow, with less pressure than the fan has and with more", async () => {
    renderWithProviders(<CoolingfinsPage />);
    await comb();
    fireEvent.click(screen.getByRole("button", { name: plain(X.play.winds.steady) }));
    setSlider(X.play.fins, "20");
    await says(S.steady, { fins: "20", plate: "46", drop: "16.7", most: "44.1" });
    setSlider(X.play.fins, "40");
    await says(S.steady_strong, { fins: "40", plate: "38", drop: "424.5", most: "44.1" });
  });

  it("sets up the paper's cooler of the first check case", async () => {
    renderWithProviders(<CoolingfinsPage />);
    await comb();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    await says(S.steady, { fins: "10", plate: "61", drop: "4.2", most: "44.1" });
    expect(sliderText(X.play.height_mm)).toMatch(/^25/);
  });

  it("previews the comb, no controls", async () => {
    renderWithProviders(<CoolingfinsPreview paused />);
    expect(await comb()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

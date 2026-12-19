/**
 * The jumping water arcs' page against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the fountain, the breakup chart and the
 * trick's parcels, every equation explained; the page's pieces, 44 cm long,
 * landing 2.00 m away where the whole jet lands; the open valve's whole jet,
 * whole for 1.54 s of its 0.64 s flight; a 2 mm nozzle breaking into 3.8 mm drops
 * after 0.18 s, 28 % of its flight; a head of 3 m landing 6.00 m away; the
 * check cases' "Set it up"; and the preview.
 */
import { describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { ArcsPage, ArcsPreview } from "./arcs-page";

const A = E.arcs;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The play's line under the sliders: where the jet or its pieces land, and whether it arrives whole. */
const status = () => screen.getAllByRole("status").find((element) => element.textContent?.includes(" m "))?.textContent;
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const scene = () => screen.findByRole("img", { name: A.view_scene });

describe("the jumping water arcs", () => {
  it("draws the fountain, the chart and the trick, every equation explained, pieces landing where the jet lands", async () => {
    mockExperiments();
    renderWithProviders(<ArcsPage />);
    await scene();
    expect(screen.getByRole("img", { name: A.view_chart })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: A.view_trick })).toBeInTheDocument();
    // Eight in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(15);
    expect(status()).toBe(fill(A.play.status.pieces, { piece: "44", range: "2.00" }));
    expect(sliderText(A.play.nozzle)).toMatch(/^8\.0\b/);
    expect(screen.getByText(A.model.range_numbers)).toBeInTheDocument();
    expect(screen.getByText(A.sweet.numbers)).toBeInTheDocument();
    expect(screen.getByText(fill(A.trick.slow, { speed: "3.13 m/s", times: "1.19" }))).toBeInTheDocument();
  });

  it("with the valve open, the whole jet lands whole: 1.54 s before it would break, 0.64 s in the air", async () => {
    mockExperiments();
    renderWithProviders(<ArcsPage />);
    await scene();
    pick(A.play.valve_steady);
    await waitFor(() =>
      expect(status()).toBe(fill(A.play.status.steady, { range: "2.00", flight: "0.64", breakup: "1.54" })),
    );
  });

  it("a 2 mm nozzle breaks into drops of 3.8 mm after 0.18 s, and the drops land where the jet would", async () => {
    mockExperiments();
    renderWithProviders(<ArcsPage />);
    await scene();
    setSlider(A.play.nozzle, "2");
    await waitFor(() =>
      expect(status()).toBe(fill(A.play.status.drops, { t: "0.18", share: "28", drop: "3.8", range: "2.00" })),
    );
  });

  it("from a head of 3 m the pieces, 77 cm long, land 6.00 m away", async () => {
    mockExperiments();
    renderWithProviders(<ArcsPage />);
    await scene();
    setSlider(A.play.head, "3");
    await waitFor(() => expect(status()).toBe(fill(A.play.status.pieces, { piece: "77", range: "6.00" })));
  });

  it("sets up the check cases: Bush's 1 cm jet, then the page's own", async () => {
    mockExperiments();
    renderWithProviders(<ArcsPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[5]));
    await waitFor(() => expect(sliderText(A.play.nozzle)).toMatch(/^10\.0\b/));
    act(() => fireEvent.click(buttons[0]));
    await waitFor(() => expect(sliderText(A.play.nozzle)).toMatch(/^8\.0\b/));
    expect(status()).toBe(fill(A.play.status.pieces, { piece: "44", range: "2.00" }));
  });

  it("previews the pieces flying, no controls", async () => {
    mockExperiments();
    renderWithProviders(<ArcsPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

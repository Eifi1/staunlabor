/**
 * The page of pencil or diamond, on the real engine's defaults (`src/test/experiments.ts`): the drawings and every equation
 * explained; the four cuts in words; the halves drawn apart; pressed sheets, whose energy nobody knows; a check case's "Set it
 * up"; and the preview.
 *
 * Nothing on the page moves by itself; the preview stands still.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { DiamondPage, DiamondPreview } from "./diamond-page";

const X = E.diamond;
const P = X.play;
const plain = (text: string) => text.replaceAll("\u00a0", " ");
/** Whether a line on the page says this sentence, its values put in. */
const says = (sentence: string, values: Record<string, string>) => {
  const wanted = plain(
    Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), sentence),
  );
  const lines = screen.getAllByRole("status").map((element) => plain(element.textContent ?? ""));
  expect(lines).toContain(wanted);
};
/** Types a value into a slider's field; its name carries the unit. */
const type = (label: string, unit: string, value: string) => {
  const field = screen.getByRole("textbox", { name: `${label} (${unit})` });
  fireEvent.change(field, { target: { value } });
  fireEvent.blur(field);
};
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const graphite = () => screen.findByRole("img", { name: X.view_graphite });

beforeEach(() => mockExperiments());

describe("pencil or diamond", () => {
  it("draws the graphite and the four bars, every equation explained, and says that the cut meets no bond", async () => {
    renderWithProviders(<DiamondPage />);
    const drawing = await graphite();
    expect(drawing.querySelectorAll("circle").length).toBeGreaterThan(50);
    expect(screen.getByRole("img", { name: X.view_cuts })).toBeInTheDocument();
    // Five in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    says(P.status.between, { energy: "0.39" });
  });

  it("counts the bonds of the other three cuts", async () => {
    renderWithProviders(<DiamondPage />);
    await graphite();
    pick(P.cuts.through);
    says(P.status.through, { bonds: "12.1", energy: "9.5", times: "24" });
    pick(P.forms.diamond);
    expect(screen.getByRole("img", { name: X.view_diamond })).toBeInTheDocument();
    says(P.status.cube, { bonds: "31.4", energy: "18.7", times: "48" });
    pick(P.cuts.face);
    says(P.status.face, { bonds: "18.2", energy: "10.8", times: "28" });
    // Diamond has no sheets to press.
    expect(screen.queryByRole("textbox", { name: `${P.sheets} (pm)` })).toBeNull();
    pick(P.forms.graphite);
    says(P.status.between, { energy: "0.39" });
  });

  it("lets go of the hold between the sheets as soon as the halves part", async () => {
    renderWithProviders(<DiamondPage />);
    const drawing = await graphite();
    const dotted = () => drawing.querySelectorAll('line[stroke-dasharray="2 4"]').length;
    const whole = dotted();
    type(P.pull, "pm", "100");
    expect(dotted()).toBeLessThan(whole);
    expect(dotted()).toBeGreaterThan(0);
  });

  it("knows the density of pressed sheets, but not what parts them", async () => {
    renderWithProviders(<DiamondPage />);
    await graphite();
    type(P.sheets, "pm", "300");
    says(P.status.pressed, { density: "2.54" });
    expect(screen.getByText(plain(P.energy_unknown), { exact: true })).toBeInTheDocument();
    type(P.sheets, "pm", "217");
    says(P.status.level, { density: "3.51" });
    type(P.sheets, "pm", "200");
    says(P.status.denser, { density: "3.81" });
    type(P.sheets, "pm", "400");
    says(P.status.apart, { density: "1.90" });
  });

  it("sets up the check of the split diamond", async () => {
    renderWithProviders(<DiamondPage />);
    await graphite();
    const cases = screen.getAllByRole("button", { name: new RegExp(E.checks.set_up) });
    act(() => fireEvent.click(cases[4]));
    expect(screen.getByRole("radio", { name: P.forms.diamond })).toBeChecked();
    says(P.status.face, { bonds: "18.2", energy: "10.8", times: "28" });
  });

  it("shows only the crystal in the preview", async () => {
    renderWithProviders(<DiamondPreview paused />);
    expect(await graphite()).toBeInTheDocument();
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.queryByRole("slider")).toBeNull();
  });
});

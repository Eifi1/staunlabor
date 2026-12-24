/**
 * The page of the scales for atoms against a mocked engine whose answer is the
 * real engine's (`src/test/experiments.ts`): the chamber, the enlarged plate
 * and the balance, every equation explained; neon's three lines, the thousand
 * atoms at once, a slit too wide, an element of one kind, atoms that miss the
 * plate; the check cases' "Set it up"; the run and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { MassspecPage, MassspecPreview } from "./massspec-page";

const P = E.massspec;
const S = P.play.status;
const fill = (line: string, values: Record<string, string> = {}) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const said = (line: string, values?: Record<string, string>) =>
  waitFor(() => expect(screen.getByText(fill(line, values))).toBeInTheDocument());
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const choose = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
/** Types a value into a slider's number box: the input of a logarithmic track holds a position, not the value. */
const typeIn = (name: string, unit: string, value: string) => {
  const box = screen.getByRole("textbox", { name: `${name} (${unit})` });
  fireEvent.change(box, { target: { value } });
  fireEvent.blur(box);
};
const scene = () => screen.findByRole("img", { name: P.view_scene });
/** The page with its scene there and its clock stopped, every atom landed. */
const full = async () => {
  renderWithProviders(<MassspecPage />);
  const view = await scene();
  press(P.play.all);
  await said(P.scene.landed, { n: "1,000", all: "1,000" });
  return view;
};

beforeEach(() => {
  mockExperiments();
});

describe("the scales for atoms", () => {
  it("draws the chamber, the plate and the balance, every equation explained, neon in three lines", async () => {
    const view = await full();
    expect(view.querySelectorAll("polyline")).toHaveLength(3);
    const plate = screen.getByRole("img", { name: P.view_chart });
    expect([...plate.querySelectorAll("text")].map((words) => words.textContent)).toEqual(
      expect.arrayContaining(["20", "905", "21", "2", "22", "93", fill(P.chart.mean, { mean: "20.18" })]),
    );
    expect(screen.getByRole("img", { name: P.view_balance }).querySelectorAll("circle")).toHaveLength(3);
    // Three in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    await said(S.apart, { element: "Neon", lines: "3", isotopes: "3" });
    expect(screen.getByText(P.model.history)).toBeInTheDocument();
    expect(screen.getByText(P.sweet.numbers)).toBeInTheDocument();
  });

  it("runs the lines together when the slit is too wide", async () => {
    await full();
    typeIn(P.play.slit, "mm", "8");
    await said(S.merged, { element: "Neon", slit: "8.0", isotopes: "3" });
    choose(P.element.krypton);
    typeIn(P.play.slit, "mm", "3");
    await said(S.partly, { element: "Krypton", lines: "4", isotopes: "6" });
  });

  it("weighs sodium: one line, no gap and no mean beside it", async () => {
    await full();
    choose(P.element.sodium);
    await said(S.one, { element: "Sodium" });
    expect(screen.getByText(P.play.no_gap)).toBeInTheDocument();
    expect(screen.queryByText(fill(P.chart.mean, { mean: "22.99" }))).toBeNull();
  });

  it("says so when the atoms miss the plate", async () => {
    await full();
    choose(P.element.krypton);
    setSlider(P.play.tesla, "0.1");
    await said(S.beyond, { element: "Krypton" });
    expect(screen.getByText(P.chart.empty)).toBeInTheDocument();
    expect(screen.getByText(fill(P.scene.landed, { n: "0", all: "1,000" }))).toBeInTheDocument();
  });

  it("sets up Dempster's sodium, and offers no button for the peptide", async () => {
    await full();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(5);
    act(() => fireEvent.click(buttons[0]));
    await said(S.one, { element: "Sodium" });
    expect(screen.getByRole("slider", { name: P.play.volts })).toHaveValue("1433");
  });

  it("lets the atoms land one after another, and starts anew from a full plate", { timeout: 180_000 }, async () => {
    await full();
    press("Run");
    await waitFor(() => expect(screen.queryByText(fill(P.scene.landed, { n: "1,000", all: "1,000" }))).toBeNull());
    await waitFor(
      () => expect(screen.queryByText(fill(P.scene.landed, { n: "0", all: "1,000" }))).not.toBeInTheDocument(),
      { timeout: 60_000 },
    );
    press("Pause");
  });

  it("previews neon in the air, no controls", async () => {
    renderWithProviders(<MassspecPreview paused />);
    const view = await scene();
    expect(view.querySelectorAll("circle").length).toBeGreaterThan(64);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

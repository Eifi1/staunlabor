/**
 * The page "The jet that bends" against a mocked engine whose defaults are the real
 * engine's (`src/test/experiments.ts`): the drawings, every equation explained; the
 * water bent; lamp oil straight, and bent once it conducts; the shielded nozzle; a comb
 * of the other sign, without charge and far off; the check cases' "Set it up"; and the
 * preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { PolarwaterPage, PolarwaterPreview } from "./polarwater-page";

const M = E.polarwater;
const P = M.play;
const S = P.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The play's line under the controls. */
const status = () =>
  screen.getAllByRole("status").find((element) => element.className.includes("text-primary"))?.textContent;
const jet = () => screen.findByRole("img", { name: M.view_jet });
const pour = (liquid: string) =>
  act(() => fireEvent.change(screen.getByRole("combobox", { name: P.liquid }), { target: { value: liquid } }));

beforeEach(() => mockExperiments());

describe("the jet that bends", () => {
  it("draws the jet, the pulls, the ions and the chart, every equation explained", async () => {
    renderWithProviders(<PolarwaterPage />);
    await jet();
    for (const name of [M.view_pulls, M.view_ions, M.view_share]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // Five in the background, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(13);
    expect(screen.getByText(M.sweet.trick)).toBeInTheDocument();
    expect(status()).toBe(fill(S.bent, { shift: "23.2" }));
    expect(screen.getByText(M.scene.plus)).toBeInTheDocument();
  });

  it("lets lamp oil fall straight until it conducts", async () => {
    renderWithProviders(<PolarwaterPage />);
    await jet();
    pour("kerosene");
    await waitFor(() => expect(status()).toBe(fill(S.insulates, { shift: "0.02" })));
    expect(screen.getByText(M.scene.none)).toBeInTheDocument();
    setSlider(P.conductivity, "-2");
    await waitFor(() => expect(status()).toBe(fill(S.bent, { shift: "29.2" })));
    expect(screen.getByRole("combobox", { name: P.liquid })).toHaveValue("own");
  });

  it("keeps the charge out of the drops with the tube", async () => {
    renderWithProviders(<PolarwaterPage />);
    await jet();
    act(() => fireEvent.click(screen.getByRole("radio", { name: P.shield_on })));
    await waitFor(() => expect(status()).toBe(fill(S.shielded, { shift: "0.05" })));
  });

  it("turns the drops' sign with the comb's, and lets go without charge or from afar", async () => {
    renderWithProviders(<PolarwaterPage />);
    await jet();
    setSlider(P.charge, "20");
    await waitFor(() => expect(screen.getByText(M.scene.minus)).toBeInTheDocument());
    expect(status()).toBe(fill(S.bent, { shift: "23.2" }));
    setSlider(P.distance, "15");
    await waitFor(() => expect(status()).toBe(fill(S.weak, { shift: "0.37" })));
    setSlider(P.charge, "0");
    await waitFor(() => expect(status()).toBe(S.no_charge));
  });

  it("sets up the tube and the purest water from the checks", async () => {
    renderWithProviders(<PolarwaterPage />);
    await jet();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    await waitFor(() => expect(status()).toBe(fill(S.shielded, { shift: "0.17" })));
    act(() => fireEvent.click(buttons[4]));
    await waitFor(() => expect(status()).toBe(fill(S.bent, { shift: "22.4" })));
    expect(screen.getByRole("combobox", { name: P.liquid })).toHaveValue("pure");
  });

  it("previews the bent jet, no controls", async () => {
    renderWithProviders(<PolarwaterPreview paused />);
    expect(await jet()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

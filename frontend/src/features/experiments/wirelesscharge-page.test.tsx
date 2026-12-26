/**
 * Charging without a plug, its page against the engine's defaults (`src/test/experiments.ts`): the drawings and every equation
 * explained; every sentence of the status with a setting that gives it; the capacitor taken away; the check cases' "Set it up"; the
 * preview. Nothing on the page moves by itself, so no frame is waited for.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { WirelesschargePage, WirelesschargePreview } from "./wirelesscharge-page";

const X = E.wirelesscharge;
const P = X.play;
/** Hard spaces as plain ones, on both sides. */
const plain = (text: string | null) => (text ?? "").replace(/\u00a0/g, " ");
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
/** The kit's stat tiles have status regions of their own, so all of them are read. */
const says = (line: string, values: Record<string, string> = {}) =>
  expect(screen.getAllByRole("status").map((region) => plain(region.textContent))).toContain(plain(fill(line, values)));
const table = () => screen.findByRole("img", { name: X.view_table });
/** A button by its words, whichever spaces stand in them. */
const press = (name: string) =>
  act(() => fireEvent.click(screen.getByRole("button", { name: (shown) => plain(shown) === plain(name) })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const slide = (name: string, value: number) => act(() => void setSlider(name, value));

beforeEach(() => {
  mockExperiments();
});

describe("charging without a plug", () => {
  it("opens with the phone in the middle, the drawings and every equation explained", async () => {
    renderWithProviders(<WirelesschargePage />);
    expect(plain((await table()).textContent)).toContain("96.9%");
    for (const name of [X.view_share, X.view_coupling]) expect(screen.getByLabelText(name)).toBeInTheDocument();
    // Five in the model, two in how it is computed, five check cases.
    expect(legends()).toHaveLength(12);
    says(P.status.middle, { share: "96.9" });
  });

  it("finds the dead spot and more behind it", async () => {
    renderWithProviders(<WirelesschargePage />);
    await table();
    press(P.to_shifted);
    says(P.status.aside, { aside: "20.0", share: "82.4", middle: "96.9" });
    press(P.to_spot);
    says(P.status.dead, { spot: "25.0" });
    expect(screen.getByText(plain(P.heat_none))).toBeInTheDocument();
    slide(P.offset, 30);
    says(P.status.beyond, { aside: "30.0", spot: "25.0", share: "66.8" });
    press(P.to_middle);
    expect(sliderText(P.offset)).toMatch(/^0/);
    says(P.status.middle, { share: "96.9" });
  });

  it("needs the capacitor once the phone lies aside or far away", async () => {
    renderWithProviders(<WirelesschargePage />);
    await table();
    pick(P.without);
    says(P.status.middle, { share: "94.3" });
    press(P.to_shifted);
    says(P.status.aside, { aside: "20.0", share: "34.5", middle: "94.3" });
    slide(P.gap, 20);
    slide(P.offset, 50);
    says(P.status.little);
  });

  it("sets up the check cases", async () => {
    renderWithProviders(<WirelesschargePage />);
    await table();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(5);
    act(() => fireEvent.click(buttons[3]));
    expect(screen.getByRole("radio", { name: P.without })).toBeChecked();
    says(P.status.aside, { aside: "20.0", share: "34.5", middle: "94.3" });
    act(() => fireEvent.click(buttons[0]));
    expect(screen.getByRole("radio", { name: P.with })).toBeChecked();
    says(P.status.beyond, { aside: "30.0", spot: "25.0", share: "66.8" });
  });

  it("previews the phone over the charger, no controls", async () => {
    renderWithProviders(<WirelesschargePreview paused />);
    expect(await table()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

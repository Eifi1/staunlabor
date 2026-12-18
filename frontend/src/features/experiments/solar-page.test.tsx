/**
 * Solar cells in a row's page against a mocked engine whose answer is the
 * real engine's (`src/test/experiments.ts`): the row, the curve and the
 * trick's chart, every equation explained; the lamp at 30 cm turning the
 * motor at 1301 rpm; cell 4 covered whole, the motor standing and the cell
 * driven to −1.75 V, half covered 530 rpm; bypass diodes keeping 1152 rpm; the
 * sun's 2334 rpm and the farthest lamp standing; the check cases' "Set it up";
 * and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { SolarPage, SolarPreview } from "./solar-page";
import { useTried } from "./tried";

const P = E.solar;
const S = P.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
/** The play's line under the controls: the motor, then the cell with the least light. */
const status = () => screen.getAllByRole("status").find((element) => element.textContent?.includes(" mA"))?.textContent;
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const flip = (name: string) => act(() => fireEvent.click(screen.getByRole("switch", { name })));
const scene = () => screen.findByRole("img", { name: P.view_scene });
const cell4 = fill(P.play.cell, { n: "4" });

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
  // jsdom has no matchMedia; here it answers as a reader's browser who asked for reduced motion.
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: query === "(prefers-reduced-motion: reduce)",
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  }));
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("solar cells in a row", () => {
  it("draws the row, the curve and the trick, every equation explained; the lamp at 30 cm turns the motor at 1301 rpm", async () => {
    renderWithProviders(<SolarPage />);
    await scene();
    expect(screen.getByRole("img", { name: P.view_curve })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: P.view_trick })).toBeInTheDocument();
    // Six in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(14);
    expect(status()).toBe(fill(S.turns, { rpm: "1,301", ma: "186", volts: "1.29" }));
    expect(screen.getByText(P.model.motor_numbers)).toBeInTheDocument();
    expect(screen.getByText(P.sweet.numbers)).toBeInTheDocument();
  });

  it("covered whole, cell 4 stops the row and is driven backwards; half covered, the motor turns at 530 rpm", async () => {
    renderWithProviders(<SolarPage />);
    await scene();
    press(cell4);
    const backwards = fill(S.reverse, { n: "4", light: "0", volts: "−1.75", mw: "31" });
    await waitFor(() => expect(status()).toBe(`${fill(S.stands, { ma: "17", need: "50" })} ${backwards}`));
    setSlider(P.play.cover, "50");
    const half = fill(S.reverse, { n: "4", light: "95", volts: "−1.08", mw: "114" });
    await waitFor(() => expect(status()).toBe(`${fill(S.turns, { rpm: "530", ma: "106", volts: "0.64" })} ${half}`));
  });

  it("with bypass diodes the motor keeps 1152 rpm, the diode carrying the current past the covered cell", async () => {
    renderWithProviders(<SolarPage />);
    await scene();
    press(cell4);
    flip(P.play.bypass);
    const diode = fill(S.diode, { n: "4", light: "0", ma: "167" });
    await waitFor(() => expect(status()).toBe(`${fill(S.turns, { rpm: "1,152", ma: "171", volts: "1.16" })} ${diode}`));
    press(P.play.uncover);
    await waitFor(() => expect(status()).toBe(fill(S.turns, { rpm: "1,301", ma: "186", volts: "1.29" })));
  });

  it("the sun turns the motor at 2334 rpm; the lamp a metre away leaves it standing", async () => {
    renderWithProviders(<SolarPage />);
    await scene();
    press(P.play.sun);
    await waitFor(() => expect(status()).toBe(fill(S.turns, { rpm: "2,334", ma: "294", volts: "2.16" })));
    expect(screen.getByRole("slider", { name: P.play.distance })).toBeDisabled();
    press(P.play.lamp);
    setSlider(P.play.distance, "100");
    await waitFor(() => expect(status()).toBe(fill(S.stands, { ma: "17", need: "50" })));
  });

  it("sets up the half-covered row and the sun again", async () => {
    renderWithProviders(<SolarPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    await waitFor(() => expect(status()).toContain(fill(S.turns, { rpm: "530", ma: "106", volts: "0.64" })));
    act(() => fireEvent.click(buttons[0]));
    await waitFor(() => expect(status()).toBe(fill(S.turns, { rpm: "2,334", ma: "294", volts: "2.16" })));
  });

  it("previews the row under the lamp, no controls", async () => {
    renderWithProviders(<SolarPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

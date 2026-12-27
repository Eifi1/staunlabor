/**
 * The page on drinking water from the sea against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`):
 * the drawings, every equation explained; what the pressure brings, too weak, just enough and strong; the exchanger; a check
 * case's "Set it up"; and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { SeawaterPage, SeawaterPreview } from "./seawater-page";

const X = E.seawater;
const P = X.play;
const S = P.status;
/** A sentence of the page or of the locale, its spaces as plain ones. */
const plain = (text: string) => text.replaceAll(/\s/g, " ");
// The page's own line: the frame has a second status region, empty and for screen readers only.
const status = () =>
  plain(screen.getAllByRole("status").find((element) => element.className.includes("text-primary"))?.textContent ?? "");
const says = (line: string, values: Record<string, string> = {}) =>
  plain(Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line));
/** Types a value into a slider's field. */
const type = (label: string, unit: string, value: string) => {
  const field = screen.getByRole("textbox", { name: `${label} (${unit})` });
  fireEvent.change(field, { target: { value } });
  fireEvent.blur(field);
};
const scene = () => screen.findByRole("img", { name: X.view_scene });

beforeEach(() => {
  mockExperiments();
});

describe("drinking water from the sea", () => {
  it("draws the piston, the pressures and the prices, every equation explained, at 60 bar", async () => {
    renderWithProviders(<SeawaterPage />);
    await scene();
    expect(screen.getByRole("img", { name: X.view_chart })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_price })).toBeInTheDocument();
    // Four in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    expect(status()).toBe(says(S.reused, { litres: "53", energy: "2.2", least: "1.1" }));
  });

  it("brings nothing below the osmotic pressure, hardly anything just above, and more the harder it pushes", async () => {
    renderWithProviders(<SeawaterPage />);
    await scene();
    type(P.pressure, "bar", "28.2");
    expect(status()).toBe(says(S.nothing, { osmotic: "28.2" }));
    expect(screen.getAllByText(P.none)).toHaveLength(2);
    type(P.pressure, "bar", "28.3");
    expect(status()).toBe(says(S.hardly, { osmotic: "28.2" }));
    type(P.pressure, "bar", "80");
    expect(status()).toBe(says(S.reused, { litres: "65", energy: "2.9", least: "1.3" }));
    type(P.salt, "g/L", "5");
    expect(status()).toBe(says(S.reused, { litres: "95", energy: "2.8", least: "0.4" }));
  });

  it("pays for the lost pressure without the exchanger", async () => {
    renderWithProviders(<SeawaterPage />);
    await scene();
    act(() => fireEvent.click(screen.getByRole("switch", { name: P.exchanger })));
    expect(status()).toBe(says(S.wasted, { litres: "53", energy: "3.9", least: "1.1" }));
  });

  it("sets a check case up: the plant without an exchanger, and with it", async () => {
    renderWithProviders(<SeawaterPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[4]));
    expect(screen.getByRole("switch", { name: P.exchanger })).not.toBeChecked();
    expect(status()).toBe(says(S.wasted, { litres: "51", energy: "3.9", least: "1.1" }));
    act(() => fireEvent.click(buttons[5]));
    expect(screen.getByRole("switch", { name: P.exchanger })).toBeChecked();
    expect(status()).toBe(says(S.reused, { litres: "50", energy: "2.0", least: "1.1" }));
  });

  it("previews the piston on its way, no controls", async () => {
    renderWithProviders(<SeawaterPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

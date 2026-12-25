/**
 * The dry ice's page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the drawings,
 * every equation explained; under the air's pressure ice and gas but never a puddle; under 10 bar ice, liquid and gas in
 * turn; the gas in the room; the check cases' "Set it up"; and the preview.
 *
 * Read for a reader who asked for reduced motion, so the ice stays cold until a slider or a button warms it.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { DryicePage, DryicePreview } from "./dryice-page";

const X = E.dryice;
const P = X.play;
const S = P.status;
/** A minus as either sign, spaces as plain ones: how the number is spelt is `formatNumber`'s. */
const plain = (text: string) => text.replaceAll(/\s/g, " ").replaceAll("−", "-");
/** The page's own line; the tiles bring status regions of theirs, empty while nothing loads. */
const status = () =>
  plain(screen.getAllByRole("status").find((element) => element.className.includes("text-primary"))?.textContent ?? "");
const says = (line: string, at = "") => plain(line.replace("{{at}}", at));
const scene = () => screen.findByRole("img", { name: X.view_scene });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const layers = () => ["solid", "liquid", "gas"].filter((phase) => screen.queryByTestId(`layer-${phase}`) !== null);
/** Types a value into a slider's field. */
const type = (label: string, unit: string, value: string) => {
  const field = screen.getByRole("textbox", { name: `${label} (${unit})` });
  fireEvent.change(field, { target: { value } });
  fireEvent.blur(field);
};

beforeEach(() => {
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

describe("the ice that never gets wet", () => {
  it("draws the vessel, the diagram and the ladder, every equation explained, all of it ice at first", async () => {
    renderWithProviders(<DryicePage />);
    await scene();
    expect(screen.getByRole("img", { name: X.view_ladder })).toBeInTheDocument();
    // Five in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    expect(status()).toBe(says(S.solid_low, "-78.5"));
    expect(layers()).toEqual(["solid"]);
  });

  it("turns to gas under the air's pressure without a puddle", async () => {
    renderWithProviders(<DryicePage />);
    await scene();
    press(P.midway);
    expect(status()).toBe(says(S.subliming, "-78.5"));
    expect(layers()).toEqual(["solid", "gas"]);
    type(P.celsius, "°C", "-50");
    expect(status()).toBe(says(S.gas_low));
    expect(layers()).toEqual(["gas"]);
  });

  it("melts and then boils under ten bar", async () => {
    renderWithProviders(<DryicePage />);
    await scene();
    press(P.pressed.replace("{{bar}}", "10"));
    expect(status()).toBe(says(S.solid_high, "-56.5"));
    press(P.midway);
    expect(status()).toBe(says(S.melting, "-56.5"));
    expect(layers()).toEqual(["solid", "liquid"]);
    press(P.midway);
    expect(status()).toBe(says(S.boiling, "-40.1"));
    expect(layers()).toEqual(["liquid", "gas"]);
    type(P.celsius, "°C", "-50");
    expect(status()).toBe(says(S.liquid, "-40.1"));
    type(P.celsius, "°C", "0");
    expect(status()).toBe(says(S.gas_high, "-56.5"));
    press(P.in_air.replace("{{bar}}", "1.01"));
    expect(status()).toBe(says(S.solid_low, "-78.5"));
  });

  it("counts the gas and its share of the room", async () => {
    renderWithProviders(<DryicePage />);
    await scene();
    expect(screen.getByText(P.gas_note.replace("{{times}}", "854"))).toBeInTheDocument();
    expect(screen.getAllByText(/^5\.3/)[0]).toBeInTheDocument();
    type(P.room, "m³", "30");
    expect(screen.getAllByText(/^1\.8/)[0]).toBeInTheDocument();
  });

  it("sets the check cases up", async () => {
    renderWithProviders(<DryicePage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    expect(status()).toBe(says(S.liquid, "22.5"));
    act(() => fireEvent.click(buttons[0]));
    expect(status()).toBe(says(S.solid_low, "-78.5"));
  });

  it("previews the vessel, no controls", async () => {
    renderWithProviders(<DryicePreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

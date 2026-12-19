/**
 * The bell under the glass's page against a mocked engine whose answer is the
 * real engine's (`src/test/experiments.ts`): the jar, the chart and the trick's
 * drawing, every equation explained; full air, heard 27.4 m off; a tenth of the
 * air 20 dB quieter, heard 2.7 m off; on the stick only 3.0 dB quieter, on foam
 * a floor 52.0 dB down, both past the continuum's end at 1 Pa; the air let in
 * again; the sound off until asked; the check cases' "Set it up"; and the
 * preview.
 *
 * The pump waits for its Run button, and the hammer stands still for a reader
 * who asked for reduced motion, so no frame runs.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { VacuumPage, VacuumPreview } from "./vacuum-page";

const V = E.vacuum;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The play's line under the controls: how much quieter, how far off it is heard. */
const status = () =>
  screen.getAllByRole("status").find((element) => /heard up to|can be heard/i.test(element.textContent ?? ""))
    ?.textContent;
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
/** Types a pressure into the slider's number box, as a reader does on its
 *  logarithmic track, whose own input holds a position, not the value. */
const typePressure = (value: string) => {
  const box = screen.getByRole("textbox", { name: `${V.play.pressure} (Pa)` });
  fireEvent.change(box, { target: { value } });
  fireEvent.blur(box);
};
const scene = () => screen.findByRole("img", { name: V.view_scene });
const rarefied = fill(V.play.status.rarefied, { pc: "2.3 Pa" });
const floorAt1Pa = (db: string, r: string) => `${fill(V.play.status.floor, { p: "1.0 Pa", db, r })} ${rarefied}`;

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

describe("the bell under the glass", () => {
  it("draws the jar, the chart and the trick, every equation explained, the bell heard 27.4 m off in full air", async () => {
    renderWithProviders(<VacuumPage />);
    await scene();
    expect(screen.getByRole("img", { name: V.view_chart })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: V.view_trick })).toBeInTheDocument();
    // Seven in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(14);
    expect(status()).toBe(fill(V.play.status.full, { r: "27.4 m" }));
    expect(screen.getByText(V.model.together_numbers)).toBeInTheDocument();
    expect(screen.getByText(V.model.mount_numbers)).toBeInTheDocument();
    expect(screen.getByText(V.sweet.numbers)).toBeInTheDocument();
    // Full air: nothing to let in.
    expect(screen.getByRole("button", { name: V.play.vent })).toBeDisabled();
  });

  it("a tenth of the air is 20 dB quieter, heard 2.7 m off; letting the air in makes it loud again", async () => {
    renderWithProviders(<VacuumPage />);
    await scene();
    typePressure("10132.5");
    await waitFor(() => expect(status()).toBe(fill(V.play.status.pumped, { p: "10.1 kPa", db: "20.0", r: "2.7 m" })));
    act(() => fireEvent.click(screen.getByRole("button", { name: V.play.vent })));
    await waitFor(() => expect(status()).toBe(fill(V.play.status.full, { r: "27.4 m" })));
  });

  it("on foam the bell stops at 52.0 dB, on the stick at 3.0 dB, both past the continuum's end at 1 Pa", async () => {
    renderWithProviders(<VacuumPage />);
    await scene();
    typePressure("1");
    await waitFor(() => expect(status()).toBe(floorAt1Pa("52.0", "6.9 cm")));
    pick(V.play.mount_stick);
    await waitFor(() => expect(status()).toBe(floorAt1Pa("3.0", "19.4 m")));
  });

  it("keeps the sound off until the reader turns it on", async () => {
    renderWithProviders(<VacuumPage />);
    await scene();
    expect(screen.getByRole("switch", { name: E.play.sound })).not.toBeChecked();
  });

  it("sets up Hauksbee's third of the air and the foam's floor", async () => {
    renderWithProviders(<VacuumPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    await waitFor(() => expect(status()).toBe(fill(V.play.status.pumped, { p: "33.8 kPa", db: "9.5", r: "9.1 m" })));
    act(() => fireEvent.click(buttons[5]));
    await waitFor(() => expect(status()).toBe(floorAt1Pa("52.0", "6.9 cm")));
  });

  it("previews the jar pumped down, no controls", async () => {
    renderWithProviders(<VacuumPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

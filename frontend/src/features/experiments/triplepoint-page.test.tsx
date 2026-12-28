/**
 * The page of the water that boils while it freezes, against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; the water with its air still over it; half frozen, boiling with
 * the valve open and quiet with it closed; too much heat from the room; the check cases' "Set it up"; and the preview.
 *
 * Read for a reader who asked for reduced motion, so the pump waits until a button starts it.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { TriplepointPage, TriplepointPreview } from "./triplepoint-page";

const X = E.triplepoint;
const P = X.play;
const S = P.status;
/** Hard spaces as plain ones: how a number and its unit are spelt is the catalogue's. */
const plain = (text: string) => text.replaceAll(/\s/g, " ");
/** The page's own line; the tiles bring status regions of theirs, empty while nothing loads. */
const status = () =>
  plain(screen.getAllByRole("status").find((element) => element.className.includes("text-primary"))?.textContent ?? "");
const says = (line: string, at = "") => plain(line.replace("{{at}}", at));
const scene = () => screen.findByRole("img", { name: X.view_scene });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const drawn = (id: string) => screen.queryByTestId(id) !== null;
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
  // No frame comes: opening the valve starts the clock, and the test reads the moment as it was set.
  vi.stubGlobal("requestAnimationFrame", () => 1);
  vi.stubGlobal("cancelAnimationFrame", () => {});
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("the water that boils while it freezes", () => {
  it("draws the jar and the three records, every equation explained, the jar full of air at first", async () => {
    renderWithProviders(<TriplepointPage />);
    await scene();
    expect(screen.getByRole("img", { name: X.view_halt })).toBeInTheDocument();
    for (const leak of ["0.1", "0.2", "0.3"]) expect(drawn(`record-${leak}`)).toBe(true);
    // Four in the model, three in how it is computed, six check cases.
    expect(legends()).toHaveLength(13);
    expect(status()).toBe(says(S.air_open, "23.4"));
    expect([drawn("gas-air"), drawn("layer-liquid"), drawn("layer-ice"), drawn("bubbles")]).toEqual([
      true,
      true,
      false,
      false,
    ]);
  });

  it("boils and freezes at once, and stands still once the valve is closed", async () => {
    renderWithProviders(<TriplepointPage />);
    await scene();
    press(P.halfway);
    expect(status()).toBe(says(S.three_freezes));
    expect([drawn("layer-liquid"), drawn("layer-ice"), drawn("bubbles")]).toEqual([true, true, true]);
    press(P.close);
    expect(status()).toBe(says(S.three_closed));
    expect([drawn("valve-closed"), drawn("bubbles")]).toEqual([true, false]);
    type(P.leak, "W/K", "0");
    expect(status()).toBe(says(S.three_rest));
    type(P.leak, "W/K", "0.8");
    press(P.open);
    expect(status()).toBe(says(S.three_melts));
  });

  it("does not offer half frozen water where the room brings too much heat", async () => {
    renderWithProviders(<TriplepointPage />);
    await scene();
    type(P.leak, "W/K", "0.7");
    expect(screen.getByRole("button", { name: P.halfway })).toBeDisabled();
    type(P.leak, "W/K", "0.5");
    expect(screen.getByRole("button", { name: P.halfway })).toBeEnabled();
  });

  it("pours in other water with the air back in the jar", async () => {
    renderWithProviders(<TriplepointPage />);
    await scene();
    press(P.halfway);
    type(P.start, "°C", "60");
    expect(status()).toBe(says(S.air_open, "199"));
    expect(drawn("layer-ice")).toBe(false);
    press(P.close);
    expect(status()).toBe(says(S.air_closed));
  });

  it("sets the check cases up", async () => {
    renderWithProviders(<TriplepointPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    const lines = [S.three_freezes, S.boils, S.ice_open, S.three_freezes, S.ice_open, S.boils_warm];
    lines.forEach((line, i) => {
      act(() => fireEvent.click(buttons[i]));
      expect(status()).toBe(says(line));
    });
  });

  it("previews the jar, no controls", async () => {
    renderWithProviders(<TriplepointPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

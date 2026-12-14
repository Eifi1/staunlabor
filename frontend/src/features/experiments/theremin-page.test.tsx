/**
 * The theremin's page against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the instrument from the side, the tone
 * against the hand's distance and the trick's two oscillators; the tone and its
 * name as the hand moves, by its number, by a drag; the answer held back until
 * the hand has come near; the check cases' "Set it up"; the instrument's
 * change; the sound off until asked; and the preview.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { ThereminPage, ThereminPreview } from "./theremin-page";
import { useTried } from "./tried";
import fixtures from "./test-fixtures.json";
import { HIGHEST_PLAYED_HZ, LOWEST_PLAYED_HZ } from "./doppler-sound";
import { NEAREST_GAP_M, figures, type Theremin } from "./simulate/theremin";

const T = E.theremin;
const START = fixtures.defaults.theremin as Theremin & { gap_m: number };

const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
/** The play card's line under the drawing: the tone and its name. */
const status = () => screen.getAllByRole("status").find((element) => element.closest(".side-views"))?.textContent;
const playing = (hz: string, note: string, cents: string) => fill(T.play.status, { hz, note, cents });
/** Types a value into a slider's number box, as a reader does on a logarithmic
 *  track, whose own input holds a position, not the value. */
const typeIn = (name: string, unit: string, value: string) => {
  const box = screen.getByRole("textbox", { name: `${name} (${unit})` });
  fireEvent.change(box, { target: { value } });
  fireEvent.blur(box);
};

/** The instrument's drawing, its box laid over its view box so a pointer's
 *  place is a place in the drawing (jsdom lays nothing out). */
async function drawing() {
  const view = await screen.findByRole("group", { name: fill(T.view_side, { cm: "30.0" }) });
  const [, , w, h] = view.getAttribute("viewBox")!.split(" ").map(Number);
  const box = { left: 0, top: 0, width: w, height: h, right: w, bottom: h, x: 0, y: 0 };
  vi.spyOn(view, "getBoundingClientRect").mockReturnValue({ ...box, toJSON: () => ({}) });
  return view;
}

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

describe("the theremin", () => {
  it("draws the instrument, the tone against the distance and the trick's oscillators, every equation explained", async () => {
    renderWithProviders(<ThereminPage />);
    expect(await screen.findByRole("group", { name: fill(T.view_side, { cm: "30.0" }) })).toBeInTheDocument();
    // Five in what happens, one in how it is computed, one for each of the four check cases.
    expect(legends()).toHaveLength(10);
    // 30 cm off: middle C, 3 cents up.
    expect(status()).toBe(playing("262.0", "C4", "+3"));
    // The fixed oscillator, on the play card and on the build card.
    expect(screen.getAllByText("284.39")).toHaveLength(2);
    expect(screen.getByText(T.model.oscillators)).toBeInTheDocument();
    expect(screen.getByText(T.sweet.trick)).toBeInTheDocument();
    expect(START).toEqual({ coil_h: 1.35e-3, tank_f: 220e-12, antenna_f: 12e-12, hand_m: 0.05, gap_m: 0.3 });
  });

  it("plays higher as the hand nears: 683.4 Hz at 10 cm, 3858.6 Hz at 5 mm, the variable oscillator slower", async () => {
    renderWithProviders(<ThereminPage />);
    await screen.findByRole("group", { name: fill(T.view_side, { cm: "30.0" }) });
    typeIn(T.play.distance, "cm", "10");
    await waitFor(() => expect(status()).toBe(playing("683.4", "F5", "−38")));
    expect(screen.getByText("283.70")).toBeInTheDocument();
    typeIn(T.play.distance, "cm", "0.5");
    await waitFor(() => expect(status()).toBe(playing("3,858.6", "B7", "−41")));
    expect(screen.getByText("280.53")).toBeInTheDocument();
    expect(figures(START, NEAREST_GAP_M).tone_hz).toBeLessThan(HIGHEST_PLAYED_HZ);
  });

  it("takes the hand where the pointer holds it along its path", async () => {
    renderWithProviders(<ThereminPage />);
    await drawing();
    // The hand's middle at 95.5 + (0.1 + 0.05)·280: its near side 10 cm from the antenna.
    fireEvent.pointerDown(screen.getByTestId("theremin-grip"), { pointerId: 1, clientX: 137.5, clientY: 58 });
    await waitFor(() => expect(status()).toBe(playing("683.4", "F5", "−38")));
    expect(screen.getByRole("group", { name: fill(T.view_side, { cm: "10.0" }) })).toBeInTheDocument();
  });

  it("holds back the answer until the hand has come within 5 cm of the antenna", async () => {
    renderWithProviders(<ThereminPage />);
    await screen.findByRole("group", { name: fill(T.view_side, { cm: "30.0" }) });
    typeIn(T.play.distance, "cm", "10");
    await waitFor(() => expect(status()).toBe(playing("683.4", "F5", "−38")));
    expect(screen.queryByText(T.play.verdict)).not.toBeInTheDocument();
    typeIn(T.play.distance, "cm", "0.5");
    expect(await screen.findByText(T.play.verdict)).toBeInTheDocument();
    // The variable oscillator slower by 1.36 %, as the answer's tile says.
    expect(screen.getByText("1.36")).toBeInTheDocument();
  });

  it("sets up the far case: the hand at 80 cm, 0.169 pF, 103.3 Hz", async () => {
    renderWithProviders(<ThereminPage />);
    await screen.findByRole("group", { name: fill(T.view_side, { cm: "30.0" }) });
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(4);
    fireEvent.click(buttons[3]);
    await waitFor(() => expect(status()).toBe(playing("103.3", "G♯2", "−9")));
    expect(screen.getByText("0.169")).toBeInTheDocument();
  });

  it("sets up the player's instrument: 285 kHz less 282 kHz, a tone of 3 kHz", async () => {
    renderWithProviders(<ThereminPage />);
    await screen.findByRole("group", { name: fill(T.view_side, { cm: "30.0" }) });
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    fireEvent.click(buttons[1]);
    await waitFor(() => expect(status()).toBe(playing("3,000.0", "F♯7", "+23")));
    // The play card's fixed oscillator and the build card's.
    expect(screen.getAllByText("285.00")).toHaveLength(2);
    expect(screen.getByText("282.00")).toBeInTheDocument();
  });

  it("plays more than twice as high with half the capacitor", async () => {
    renderWithProviders(<ThereminPage />);
    await screen.findByRole("group", { name: fill(T.view_side, { cm: "30.0" }) });
    typeIn(T.change.tank, "pF", "110");
    await waitFor(() => expect(status()).toBe(playing("686.3", "F5", "−30")));
    expect(686.3 / 262.0).toBeGreaterThan(2);
  });

  it("keeps the sound off until asked and plays 20 to 4000 Hz, as its words say", async () => {
    renderWithProviders(<ThereminPage />);
    await screen.findByRole("group", { name: fill(T.view_side, { cm: "30.0" }) });
    expect([LOWEST_PLAYED_HZ, HIGHEST_PLAYED_HZ]).toEqual([20, 4000]);
    expect(screen.queryByRole("slider", { name: T.play.volume })).not.toBeInTheDocument();
    expect(screen.getByText(T.computed.sound)).toBeInTheDocument();
  });

  it("previews the hand swinging to the antenna and back, no controls", async () => {
    renderWithProviders(<ThereminPreview paused />);
    expect(await screen.findByRole("img", { name: fill(T.view_side, { cm: "60.0" }) })).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

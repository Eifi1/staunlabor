/**
 * From to-and-fro to forwards, the page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the
 * circuit, both charts, every equation explained; none, one and four diodes; the capacitor and the two paces; the sliders; the
 * circuit running; a check case's "Set it up"; and the preview.
 *
 * The frames are the test's own, so the slow motion takes no time.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { RectifierPage, RectifierPreview } from "./rectifier-page";

const M = E.rectifier;
const S = M.play.status;
const plain = (text: string | null | undefined) => (text ?? "").replaceAll("\u00a0", " ");
const fill = (line: string, values: Record<string, string>) =>
  plain(Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line));
/** The line under the sliders: the kit's tiles have empty status regions of their own, so it is found by its words. */
const says = (line: string, values: Record<string, string>) =>
  waitFor(() => expect(screen.getAllByRole("status").map((e) => plain(e.textContent))).toContain(fill(line, values)));
const press = (name: string) =>
  act(() => fireEvent.click(screen.getByRole("button", { name: (words) => plain(words) === plain(name) })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
/** Types a number into a slider's field: its track is logarithmic. */
const type = (label: string, unit: string, value: number) => {
  const field = screen.getByRole("textbox", { name: `${label} (${unit})` });
  fireEvent.change(field, { target: { value: String(value) } });
  fireEvent.blur(field);
};
const store = () => screen.getByRole("switch", { name: M.play.smoothed });
const scene = () => screen.findByRole("img", { name: M.view_scene });
const drawn = async () => plain((await scene()).textContent);

let frames: FrameRequestCallback[] = [];
let clock = 0;
/** Lets so many frames of a tenth of a second pass. */
function run(count: number) {
  clock = Math.max(clock, performance.now());
  for (let i = 0; i < count && frames.length > 0; i++) {
    const due = frames;
    frames = [];
    clock += 100;
    act(() => due.forEach((frame) => frame(clock)));
  }
}

beforeEach(() => {
  mockExperiments();
  frames = [];
  clock = 0;
  vi.stubGlobal("requestAnimationFrame", (frame: FrameRequestCallback) => frames.push(frame));
  vi.stubGlobal("cancelAnimationFrame", () => {
    frames = [];
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("from to-and-fro to forwards", () => {
  it("draws the circuit and both charts, every equation explained, with the capacitor in", async () => {
    renderWithProviders(<RectifierPage />);
    await scene();
    expect(screen.getByRole("img", { name: M.view_wave })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: M.view_capacitor })).toBeInTheDocument();
    // Three in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    await says(S.rippled, { low: "13.0", high: "15.6", pulses: "100" });
  });

  it("goes to and fro without a diode, forwards in pushes with one and with four", async () => {
    renderWithProviders(<RectifierPage />);
    await scene();
    act(() => fireEvent.click(store()));
    await says(S.pulsing, { high: "15.6", pulses: "100" });
    pick(M.play.one);
    await says(S.pulsing, { high: "16.3", pulses: "50" });
    pick(M.play.none);
    await waitFor(() => expect(screen.getAllByRole("status").some((e) => /To and fro/.test(e.textContent))).toBe(true));
    expect(store()).toBeDisabled();
    expect(screen.getByRole("slider", { name: M.play.drop })).toBeDisabled();
    expect(await drawn()).not.toContain(M.scene.capacitor);
  });

  it("does the same two thousand times as fast with the small capacitor, and holds still with the large one", async () => {
    renderWithProviders(<RectifierPage />);
    await scene();
    press(M.circuits.new);
    await says(S.rippled, { low: "13.0", high: "15.6", pulses: "200,000" });
    type(M.play.capacitor, "µF", 2200);
    await says(S.steady, { high: "15.6", least: "0.1" });
    press(M.circuits.old);
    await says(S.rippled, { low: "13.0", high: "15.6", pulses: "100" });
  });

  it("runs from the source, which fills the capacitor too, to the capacitor's turn", async () => {
    renderWithProviders(<RectifierPage />);
    await scene();
    if (frames.length === 0) press("Start");
    const seen = new Set<string>();
    for (let i = 0; i < 70; i++) {
      run(1);
      const text = await drawn();
      for (const key of ["fed", "fills", "stored"] as const) if (text.includes(M.scene[key])) seen.add(key);
    }
    expect([...seen].sort()).toEqual(["fed", "fills", "stored"]);
  }, 60_000);

  it("sets up a case at its moment", async () => {
    renderWithProviders(<RectifierPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    expect(await drawn()).toContain(M.scene.shut);
    await says(S.pulsing, { high: "17.0", pulses: "50" });
    act(() => fireEvent.click(buttons[3]));
    expect(await drawn()).toContain("15.6 V");
    expect(await drawn()).toContain(M.scene.fed);
    act(() => fireEvent.click(buttons[5]));
    expect(await drawn()).toContain(M.scene.stored);
  });

  it("previews the circuit, no controls", async () => {
    renderWithProviders(<RectifierPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

/**
 * The page "One flash, two beeps" against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`):
 * the drawings and every equation explained; one showing without sound and one stopped; a whole run of sixteen on faked
 * frames, its beeps laid on a faked audio clock; the model's settings; the check cases' "Set it up"; the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { SoundflashPage, SoundflashPreview } from "./soundflash-page";

const C = E.soundflash;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const status = () => document.querySelector("p[role=status]")?.textContent ?? "";
const model = () => screen.getByTestId("model-status").textContent;
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const stage = () => screen.findByRole("img", { name: C.view_stage });
const lit = () => screen.getByTestId("disc").getAttribute("opacity") === "1";
const sounding = (kind: string, two: string, alone: string) => fill(C.play.status.sound, { kind, two, alone });

/** Every beep's start on the faked audio clock, s. */
let beeps: number[] = [];
class FakeContext {
  state = "running";
  currentTime = 0;
  destination = {};
  createGain() {
    const param = { value: 0, setValueAtTime: vi.fn(), linearRampToValueAtTime: vi.fn() };
    return { gain: param, connect: vi.fn() };
  }
  createOscillator() {
    return {
      type: "sine",
      frequency: { value: 0 },
      connect: vi.fn(),
      start: (at: number) => void beeps.push(at),
      stop: vi.fn(),
    };
  }
  close() {
    return Promise.resolve();
  }
}

/** The browser's frames, stepped by hand. */
let now = 0;
let frames = new Map<number, FrameRequestCallback>();
let handles = 0;
function fakeFrames() {
  now = 1000;
  frames = new Map();
  vi.spyOn(performance, "now").mockImplementation(() => now);
  vi.spyOn(window, "requestAnimationFrame").mockImplementation((frame) => {
    handles += 1;
    frames.set(handles, frame);
    return handles;
  });
  vi.spyOn(window, "cancelAnimationFrame").mockImplementation((handle) => void frames.delete(handle));
}
const after = (ms: number) =>
  act(() => {
    now += ms;
    const due = [...frames.values()];
    frames.clear();
    for (const frame of due) frame(now);
  });
/** One showing from its first frame to its end; how often the disc lit up. */
function watched(): number {
  let flashes = 0;
  let before = false;
  after(16);
  after(984);
  for (let ms = 0; ms < 560; ms += 16) {
    after(16);
    if (lit() && !before) flashes += 1;
    before = lit();
  }
  return flashes;
}

beforeEach(() => {
  mockExperiments();
  beeps = [];
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("one flash, two beeps", () => {
  it("draws the field, the counts and the trick, every equation explained", async () => {
    renderWithProviders(<SoundflashPage />);
    await stage();
    for (const name of [C.view_bells, C.view_delay]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    expect(screen.getAllByTestId("light")).toHaveLength(1);
    expect(screen.getAllByTestId("sound")).toHaveLength(2);
    expect(screen.getAllByTestId("shares")).toHaveLength(2);
    expect(screen.getAllByTestId("measured")).toHaveLength(4);
    // Three in the model, one in how it is computed, five check cases.
    expect(legends()).toHaveLength(9);
    expect(lit()).toBe(false);
    expect(status()).toBe(C.run.status.silent);
    expect(model()).toBe(sounding(C.kinds.k12, "59", "21"));
    // Without Web Audio there is no sound to turn on, and no run.
    expect(screen.getByRole("switch", { name: E.play.sound })).toBeDisabled();
    expect(screen.getByRole("button", { name: C.run.start })).toBeDisabled();
  });

  it("shows one flash when asked, and stops at once", async () => {
    renderWithProviders(<SoundflashPage />);
    await stage();
    fakeFrames();
    press(C.run.once);
    expect(status()).toBe(C.run.status.once);
    expect(watched()).toBe(1);
    expect(status()).toBe(C.run.status.silent);
    press(C.run.once);
    after(16);
    after(1000);
    expect(lit()).toBe(true);
    press(C.run.stop);
    expect(lit()).toBe(false);
    expect(screen.getByRole("button", { name: C.run.once })).toBeInTheDocument();
  });

  it("counts sixteen: what is shown stays hidden, and the answers stand beside the model's", async () => {
    vi.stubGlobal("AudioContext", FakeContext);
    renderWithProviders(<SoundflashPage />);
    await stage();
    act(() => fireEvent.click(screen.getByRole("switch", { name: E.play.sound })));
    expect(status()).toBe(C.run.status.ready);
    fakeFrames();
    press(C.run.start);
    let flashes = 0;
    for (let n = 1; n <= 16; n++) {
      expect(status()).toBe(fill(C.run.status.look, { n: String(n), all: "16" }));
      expect(screen.queryByTestId("light")).not.toBeInTheDocument();
      // An answer before the showing is over does not count.
      press(C.run.saw_two);
      flashes += watched();
      expect(status()).toBe(fill(C.run.status.ask, { n: String(n), all: "16" }));
      press(C.run.saw_two);
    }
    // Four of each kind: 4·(1 + 1 + 2 + 2) flashes, 4·(1 + 2 + 1 + 2) beeps, the first of each a second ahead.
    expect(flashes).toBe(24);
    expect(beeps).toHaveLength(24);
    expect(beeps.filter((at) => at === 1)).toHaveLength(16);
    expect(status()).toBe(fill(C.run.status.done, { all: "4", two: "4", one: "4" }));
    expect(screen.getByRole("img", { name: C.view_counts })).toBeInTheDocument();
    expect(screen.getAllByTestId("yours")).toHaveLength(4);
  });

  it("follows the model's settings and the kind of showing", async () => {
    renderWithProviders(<SoundflashPage />);
    await stage();
    setSlider(C.play.common, "0");
    await waitFor(() => expect(model()).toBe(sounding(C.kinds.k12, "21", "21")));
    setSlider(C.play.common, "0.62");
    setSlider(C.run.delay_ms, "150");
    await waitFor(() => expect(model()).toBe(sounding(C.kinds.k12, "40", "21")));
    act(() => fireEvent.click(screen.getByRole("radio", { name: "0" })));
    await waitFor(() => expect(model()).toBe(fill(C.play.status.silent, { kind: C.kinds.k10, two: "21" })));
    expect(screen.queryByTestId("sound")).not.toBeInTheDocument();
    expect(screen.getAllByTestId("bell")).toHaveLength(1);
    // The dot stands on the chart only for the two kinds it draws.
    expect(screen.queryByTestId("now")).not.toBeInTheDocument();
  });

  it("sets up the check cases", async () => {
    renderWithProviders(<SoundflashPage />);
    await stage();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(5);
    act(() => fireEvent.click(buttons[2]));
    await waitFor(() => expect(model()).toBe(sounding(C.kinds.k12, "83", "21")));
    act(() => fireEvent.click(buttons[4]));
    await waitFor(() => expect(model()).toBe(sounding(C.kinds.k12, "21", "21")));
  });

  it("previews the flash with its beeps, no controls", async () => {
    renderWithProviders(<SoundflashPreview paused />);
    await stage();
    expect(lit()).toBe(true);
    expect(screen.getAllByTestId("sound")).toHaveLength(2);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

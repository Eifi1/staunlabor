/**
 * The page of the many notes without a valve against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; the tone that stays while the lips rise, and jumps;
 * the bare pipe that misses the fanfare; the melody low and high; the piece played; the check cases' "Set it up"; and the
 * preview.
 *
 * Read for a reader who asked for reduced motion; the piece runs on faked frames.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { TrumpetPage, TrumpetPreview } from "./trumpet-page";

const X = E.trumpet;
const S = X.play.status;
/** Found as the library reads a text: its hard spaces as plain ones. */
const plain = (text: string) => text.replace(/\u00a0/g, " ");
const fill = (line: string, values: Record<string, string>) =>
  plain(Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line));
const status = () =>
  plain(
    screen
      .getAllByRole("status")
      .map((element) => element.textContent)
      .join(" "),
  );
const says = () => plain(screen.getByTestId("tune-says").textContent ?? "");
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (group: string, name: string) =>
  act(() => fireEvent.click(within(screen.getByRole("radiogroup", { name: group })).getByRole("radio", { name })));
const scene = () => screen.findByRole("img", { name: X.view_horn });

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

describe("many notes without a valve", () => {
  it("draws the tube, the piece and the three rows, every equation explained", async () => {
    renderWithProviders(<TrumpetPage />);
    await scene();
    for (const name of [X.view_tune, X.view_rows]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Three in the model, three in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    expect(screen.getAllByTestId("own-tone")).toHaveLength(15);
    expect(status()).toContain(fill(S.sounds, { lips: "320", n: "4", note: "D♯4", hz: "310" }));
    expect(status()).toContain(fill(S.row, { steps: "4.00", step: "77.5" }));
    expect(says()).toBe(fill(X.tune.fits, { all: "6" }));
  });

  it("keeps the tone while the lips rise, then jumps to the next", async () => {
    renderWithProviders(<TrumpetPage />);
    await scene();
    setSlider(X.play.lips, "346");
    expect(status()).toContain(fill(S.sounds, { lips: "346", n: "4", note: "D♯4", hz: "310" }));
    setSlider(X.play.lips, "347");
    expect(status()).toContain(fill(S.sounds, { lips: "347", n: "5", note: "G4", hz: "387" }));
    setSlider(X.play.lips, "49");
    expect(status()).toContain(plain(S.first));
  });

  it("misses the whole fanfare on a bare tube", async () => {
    renderWithProviders(<TrumpetPage />);
    await scene();
    pick(X.play.build, X.play.build_pipe);
    expect(says()).toBe(fill(X.tune.off, { off: "6", all: "6" }));
    expect(status()).toContain(fill(S.pipe, { steps: "7.19" }));
  });

  it("lacks notes of the melody low down and has nearly all of them high up", async () => {
    renderWithProviders(<TrumpetPage />);
    await scene();
    pick(X.play.tune, X.play.tune_low);
    expect(says()).toBe(fill(X.tune.off, { off: "6", all: "14" }));
    pick(X.play.tune, X.play.tune_high);
    expect(says()).toBe(fill(X.tune.off, { off: "2", all: "14" }));
  });

  it("sets up the bare tube of its last check case, and goes back to the start", async () => {
    renderWithProviders(<TrumpetPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[5]));
    await waitFor(() => expect(screen.getByRole("radio", { name: X.play.build_pipe })).toBeChecked());
    expect(status()).toContain(fill(S.sounds, { lips: "202", n: "3", note: "G3", hz: "202" }));
    press(X.play.again);
    expect(sliderText(X.play.lips)).toMatch(/^320\b/);
    expect(screen.getByRole("radio", { name: X.play.build_whole })).toBeChecked();
  });

  it("plays the fanfare once, a note every half second, and leaves the lips on the last", async () => {
    let frames: FrameRequestCallback[] = [];
    let now = 0;
    vi.stubGlobal("requestAnimationFrame", (frame: FrameRequestCallback) => frames.push(frame));
    vi.stubGlobal("cancelAnimationFrame", () => {
      frames = [];
    });
    const run = (seconds: number) => {
      for (const end = now + 1000 * seconds; now < end;) {
        now += 50;
        const due = frames;
        frames = [];
        act(() => due.forEach((frame) => frame(now)));
      }
    };
    renderWithProviders(<TrumpetPage />);
    await scene();
    press("Start");
    run(0.3);
    expect(status()).toContain(fill(S.sounds, { lips: "232", n: "3", note: "A♯3", hz: "231" }));
    run(4);
    expect(status()).toContain(fill(S.sounds, { lips: "464", n: "6", note: "A♯4", hz: "470" }));
    expect(screen.getByRole("button", { name: "Start" })).toBeInTheDocument();
  });

  it("previews the melody, no controls", async () => {
    renderWithProviders(<TrumpetPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

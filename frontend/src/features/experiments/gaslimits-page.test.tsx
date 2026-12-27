/**
 * The page on a gas's limits against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the
 * drawings, every equation explained; too much gas at the start and no flame; the flame between the limits; too little; another
 * gas and room; a run that airs the room, stops at a hand on the slider and goes back; a check case's "Set it up"; the preview.
 *
 * Nothing moves until Start; the runs are driven by faked frames.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { formatNumber } from "@/shared/lib/format";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { GaslimitsPage, GaslimitsPreview } from "./gaslimits-page";
import { figures, type Setup } from "./simulate/gaslimits";

const X = E.gaslimits;
const P = X.play;
const START: Setup = { gas: "methane", share_pct: 20, room_m3: 40 };
/** The hard spaces of a text as plain ones, on both sides of a comparison. */
const plain = (text: string | null) => (text ?? "").replaceAll("\u00a0", " ");
const room = () => screen.findByRole("img", { name: X.view_room });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const choose = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const track = () => screen.getByRole("slider", { name: P.share });

/** The page's line for a setup, its state named by the test. */
function line(state: keyof typeof P.status, setup: Setup): string {
  const shown = figures(setup);
  const share = (pct: number) => formatNumber(pct, pct < 1 ? 2 : 1, "en");
  const parts = P.parts
    .replace("{{gas}}", share(setup.share_pct))
    .replace("{{oxygen}}", share(shown.oxygen_pct))
    .replace("{{burnable}}", share(shown.burnable_pct));
  return plain(`${P.status[state]} ${parts}`);
}
/** Among the status regions (the stat tiles have empty ones). */
const says = (words: string) =>
  expect(screen.getAllByRole("status").map((element) => plain(element.textContent))).toContain(words);

beforeEach(() => {
  mockExperiments();
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

/** So many frames of 16 ms, each drawn before the next, as in a browser. */
const pass = (frames: number) => {
  for (let i = 0; i < frames; i += 1) act(() => vi.advanceTimersByTime(16));
};
const fakeFrames = () => vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance"] });

describe("when a gas will light", () => {
  it("draws the room and both charts, every equation explained, too much gas at the start", async () => {
    renderWithProviders(<GaslimitsPage />);
    const view = await room();
    expect(view).toHaveTextContent(X.scene.rich);
    // Four hundred dots of air and three of the legend.
    expect(view.querySelectorAll("circle")).toHaveLength(403);
    expect(screen.getByRole("img", { name: X.view_limits })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_chart })).toBeInTheDocument();
    // Two in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(10);
    says(line("rich", START));
  });

  it("burns between the limits, and with too little gas no more", async () => {
    renderWithProviders(<GaslimitsPage />);
    const view = await room();
    choose(X.gases.hydrogen);
    says(line("burns", { ...START, gas: "hydrogen" }));
    expect(view).toHaveTextContent(X.scene.burns);
    // The track's left end is a tenth of a percent.
    setSlider(P.share, track().getAttribute("min") ?? "0");
    says(line("faint", { ...START, gas: "hydrogen", share_pct: 0.1 }));
    expect(view).toHaveTextContent(X.scene.lean);
  });

  it("holds the litres against the room", async () => {
    renderWithProviders(<GaslimitsPage />);
    const view = await room();
    setSlider(P.room, 100);
    const litres = formatNumber(figures({ ...START, room_m3: 100 }).litres, 0, "en");
    expect(view).toHaveTextContent(plain(X.scene.room).replace("{{room}}", "100").replace("{{litres}}", litres));
  });

  it("airs the room while it runs, stops at a hand on the slider and goes back to the start", async () => {
    renderWithProviders(<GaslimitsPage />);
    const view = await room();
    fakeFrames();
    expect(screen.getByRole("button", { name: PLAY.restart })).toBeDisabled();
    const before = track().getAttribute("aria-valuetext");
    press(PLAY.start);
    pass(90);
    const after = track().getAttribute("aria-valuetext");
    expect(after).not.toBe(before);
    expect(view).toHaveTextContent(X.scene.burns);
    act(() => fireEvent.focus(track()));
    pass(30);
    expect(track().getAttribute("aria-valuetext")).toBe(after);
    press(PLAY.restart);
    expect(view).toHaveTextContent(X.scene.rich);
  });

  it("sets a check case up: methane that has to be smelled, and no more air to let in", async () => {
    renderWithProviders(<GaslimitsPage />);
    await room();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[4]));
    says(line("lean", { ...START, share_pct: 1 }));
    expect(screen.getByRole("button", { name: PLAY.start })).toBeDisabled();
  });

  it("previews the room, no controls", async () => {
    renderWithProviders(<GaslimitsPreview paused />);
    expect(await room()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

/**
 * One in a hundred billion's page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the
 * drawings, every equation explained; the start above the threshold; a tenth at a press, the threshold at another; propane, of
 * which a gram is not enough; the cork taint in its bottle; a run that thins out and stops at a hand on the slider; a check
 * case's "Set it up"; the preview.
 *
 * Nothing moves until Start; the one run is driven by faked frames.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { amount, count, written } from "./faintsmell-format";
import { FaintsmellPage, FaintsmellPreview } from "./faintsmell-page";
import { figures, type Setup } from "./simulate/faintsmell";

const X = E.faintsmell;
const P = X.play;
const START: Setup = { substance: "mercaptan", tenths: 4, room_m3: 50 };
const cube = () => screen.findByRole("img", { name: X.view_cube });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const choose = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const dots = async () => (await cube()).querySelectorAll("circle").length;

/** The page's line for a setup, its state named by the test. */
function line(state: keyof typeof P.status, setup: Setup): string {
  const shown = figures(setup);
  const [over, under] = [count(shown.times, "en"), count(1 / shown.times, "en")];
  const said = P.status[state]
    .replace("{{over}}", over)
    .replace("{{under}}", under)
    .replace("{{least}}", written(amount(shown.least_g), "en"));
  const from = setup.substance === "cork" ? P.in_sip : P.in_sniff;
  return `${said} ${from.replace("{{n}}", count(shown.sample, "en"))}`;
}
/** Among the status regions (the stat tiles have empty ones), the hard spaces kept. */
const says = (words: string) =>
  expect(screen.getAllByRole("status").map((element) => element.textContent)).toContain(words);

/** A second of frames, each drawn before the next one comes, as in a browser. */
const aSecond = () => {
  for (let i = 0; i < 63; i += 1) act(() => vi.advanceTimersByTime(16));
};

beforeEach(() => {
  mockExperiments();
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("one in a hundred billion", () => {
  it("draws the cube and both ladders, every equation explained, the start above the threshold", async () => {
    renderWithProviders(<FaintsmellPage />);
    // 155.1 molecules on average.
    expect(await dots()).toBe(155);
    expect(screen.getByRole("img", { name: X.view_ladder })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_last })).toBeInTheDocument();
    // Three in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    says(line("smelled", START));
  });

  it("takes a tenth at a press, and goes to the threshold at another", async () => {
    renderWithProviders(<FaintsmellPage />);
    await cube();
    press(P.tenth);
    says(line("smelled", { ...START, tenths: 5 }));
    press(P.tenth);
    says(line("edge", { ...START, tenths: 6 }));
    press(P.tenth);
    says(line("lost", { ...START, tenths: 7 }));
    press(P.to_threshold);
    says(line("edge", { ...START, tenths: figures(START).least_tenths }));
  });

  it("finds a whole gram of propane too little, and offers no way to its threshold", async () => {
    renderWithProviders(<FaintsmellPage />);
    await cube();
    choose(X.substances.propane);
    setSlider(P.tenths, 0);
    says(line("never", { ...START, substance: "propane", tenths: 0 }));
    expect(screen.getByRole("button", { name: P.to_threshold })).toBeDisabled();
  });

  it("keeps the cork taint in its bottle", async () => {
    renderWithProviders(<FaintsmellPage />);
    await cube();
    choose(X.substances.cork);
    says(line("smelled", { ...START, substance: "cork" }));
    expect(screen.getByRole("slider", { name: P.room })).toBeDisabled();
    expect(screen.getByText(P.sip)).toBeInTheDocument();
  });

  it("thins out while it runs and stops at a hand on the slider", async () => {
    renderWithProviders(<FaintsmellPage />);
    await cube();
    vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance"] });
    press(PLAY.start);
    const slider = () => screen.getByRole("slider", { name: P.tenths });
    const before = slider().getAttribute("aria-valuetext");
    aSecond();
    const after = slider().getAttribute("aria-valuetext");
    expect(after).not.toBe(before);
    act(() => fireEvent.focus(slider()));
    aSecond();
    expect(slider().getAttribute("aria-valuetext")).toBe(after);
  });

  it("sets a check case up: the cork taint at its threshold", async () => {
    renderWithProviders(<FaintsmellPage />);
    await cube();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    says(line("edge", { substance: "cork", tenths: 8.8, room_m3: 50 }));
    expect(screen.getByRole("radio", { name: X.substances.cork })).toBeChecked();
  });

  it("previews the cube, no controls", async () => {
    renderWithProviders(<FaintsmellPreview paused />);
    expect(await cube()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

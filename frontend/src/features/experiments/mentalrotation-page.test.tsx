/**
 * The page on turning in the head against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`):
 * the drawings, every equation explained; a whole run answered by the digits, its line and its wrong answer; Stop; the
 * model turned back at once for a reader who asked for reduced motion, the same and mirrored; the turning on faked
 * frames; the sliders; the check cases' "Set it up"; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { E, legends, mockExperiments, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { MentalrotationPage, MentalrotationPreview } from "./mentalrotation-page";
import { PRACTICE, session } from "./simulate/mentalrotation";

const X = E.mentalrotation;
const S = X.play.status;
/** The run's own line; the kit's tiles keep an empty live region beside it. */
const status = () => screen.getAllByRole("status").find((element) => element.textContent !== "")!;
const filled = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
/** Picks an option by its words: the run's choices and the model's share some, the model's stand last. */
const pick = (name: string) => act(() => fireEvent.click(screen.getAllByRole("radio", { name }).at(-1)!));
/** Types `value` into a slider's number. */
const typeIn = (name: string, value: string) => {
  const box = screen.getByRole("textbox", { name });
  act(() => fireEvent.change(box, { target: { value } }));
  act(() => fireEvent.blur(box));
};
const run = () => screen.findByRole("img", { name: X.view_run });
const model = () => screen.findByRole("img", { name: X.view_turn });
/** jsdom has no matchMedia; here it answers as the browser of a reader who did or did not ask for reduced motion. */
const motion = (reduced: boolean) =>
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: reduced && query === "(prefers-reduced-motion: reduce)",
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  }));

beforeEach(() => {
  mockExperiments();
  motion(true);
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("turning in the head", () => {
  it("draws an example, the model and the two measurements, every equation explained", async () => {
    renderWithProviders(<MentalrotationPage />);
    expect(within(await run()).getByText(X.run.example)).toBeInTheDocument();
    for (const name of [X.view_turn, X.view_chart, X.view_trick]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // Two in the model, three in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    expect(status()).toHaveTextContent(X.run.status.idle);
    expect(screen.getByText(S.ready)).toBeInTheDocument();
    expect(screen.queryByRole("img", { name: X.view_times })).not.toBeInTheDocument();
  });

  it("times a whole run and draws the line through the same pairs", { timeout: 180_000 }, async () => {
    // The page's clock is set by hand, so that every answer takes 1 s and a second more for every 60°.
    let now = 0;
    vi.spyOn(performance, "now").mockImplementation(() => now);
    renderWithProviders(<MentalrotationPage />);
    await run();
    press(X.run.start);
    const trials = session(1971, 3);
    for (const [k, trial] of trials.entries()) {
      const progress =
        k < PRACTICE
          ? filled(X.run.practice, { n: String(k + 1), all: "4" })
          : filled(X.run.progress, { n: String(k - PRACTICE + 1), all: "24" });
      const view = await run();
      await waitFor(() => expect(within(view).getByText(progress)).toBeInTheDocument(), { timeout: 60_000 });
      await waitFor(() => expect(view.querySelectorAll("polygon").length).toBeGreaterThan(0), { timeout: 60_000 });
      // The clock starts with a frame after the pair is there; an answer before it does not count.
      await act(() => new Promise<void>((done) => requestAnimationFrame(() => requestAnimationFrame(() => done()))));
      now += 1000 * (1 + trial.angle_deg / 60);
      // The first counted mirrored pair wrong, the rest right.
      const wrong = k === trials.findIndex((other, i) => i >= PRACTICE && other.mirrored);
      act(() => {
        fireEvent.keyDown(window, { key: trial.mirrored !== wrong ? "2" : "1" });
      });
    }
    const told = filled(X.run.status.turns, { rate: "60", slow: "60", fast: "60" });
    await waitFor(() => expect(status()).toHaveTextContent(told), { timeout: 60_000 });
    const chart = screen.getByRole("img", { name: X.view_times });
    expect(within(chart).getAllByTestId("same")).toHaveLength(12);
    expect(within(chart).getAllByTestId("mirrored")).toHaveLength(11);
    expect(screen.getByText(filled(X.run.of_all, { all: "24" }))).toBeInTheDocument();
  });

  it("stops at once and gives the choices back", async () => {
    renderWithProviders(<MentalrotationPage />);
    await run();
    press(X.run.start);
    expect(await screen.findByRole("button", { name: `1 ${X.run.same}` })).toBeInTheDocument();
    expect(status()).toHaveTextContent(X.run.status.running);
    press(X.run.stop);
    expect(status()).toHaveTextContent(X.run.status.idle);
    expect(screen.queryByRole("button", { name: `1 ${X.run.same}` })).not.toBeInTheDocument();
  });

  it("turns the same shape back until it fits, a mirrored one but for its end", async () => {
    renderWithProviders(<MentalrotationPage />);
    expect(within(await model()).getByText(filled(X.scene.left, { deg: "120" }))).toBeInTheDocument();
    press(X.play.turn);
    expect(screen.getByText(filled(S.same, { all: "3.0", turn: "2.0" }))).toBeInTheDocument();
    expect(within(await model()).getByText(X.scene.back)).toBeInTheDocument();
    pick(X.run.mirrored);
    expect(screen.getByText(S.ready)).toBeInTheDocument();
    press(X.play.turn);
    expect(screen.getByText(filled(S.mirrored, { fit: "8", all: "4.0", turn: "2.0" }))).toBeInTheDocument();
    pick("2");
    press(X.play.turn);
    expect(screen.getByText(filled(S.mirrored, { fit: "7", all: "4.0", turn: "2.0" }))).toBeInTheDocument();
  });

  it("looks first, then turns, then finds the end that does not fit", async () => {
    motion(false);
    // The frames are taken by hand: each call lets 50 ms pass.
    let now = 0;
    let waiting: FrameRequestCallback[] = [];
    vi.stubGlobal("requestAnimationFrame", (call: FrameRequestCallback) => waiting.push(call));
    vi.stubGlobal("cancelAnimationFrame", () => {});
    const pass = (seconds: number) => {
      for (let k = 0; k < seconds * 20; k += 1) {
        const calls = waiting;
        waiting = [];
        now += 50;
        act(() => calls.forEach((call) => call(now)));
      }
    };
    renderWithProviders(<MentalrotationPage />);
    await model();
    pick(X.run.mirrored);
    press(X.play.turn);
    pass(0.5);
    expect(screen.getByText(S.looking)).toBeInTheDocument();
    pass(1.5);
    expect(screen.getByText(S.turning)).toBeInTheDocument();
    pass(1.5);
    expect(screen.getByText(S.comparing)).toBeInTheDocument();
    pass(1);
    expect(screen.getByText(filled(S.mirrored, { fit: "8", all: "4.0", turn: "2.0" }))).toBeInTheDocument();
  });

  it("follows the angle and the rate", async () => {
    renderWithProviders(<MentalrotationPage />);
    await model();
    typeIn(`${X.play.angle} (°)`, "0");
    press(X.play.turn);
    expect(screen.getByText(filled(S.same, { all: "1.0", turn: "0.0" }))).toBeInTheDocument();
    typeIn(`${X.play.angle} (°)`, "180");
    typeIn(`${X.play.rate} (°/s)`, "20");
    press(X.play.turn);
    expect(screen.getByText(filled(S.same, { all: "10.0", turn: "9.0" }))).toBeInTheDocument();
  });

  it("sets up the slowest of 1971 and a mirrored pair", async () => {
    renderWithProviders(<MentalrotationPage />);
    await model();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    expect(sliderText(X.play.rate)).toMatch(/^36\b/);
    act(() => fireEvent.click(buttons[4]));
    press(X.play.turn);
    expect(screen.getByText(filled(S.mirrored, { fit: "8", all: "3.5", turn: "1.5" }))).toBeInTheDocument();
  });

  it("previews the turning, no controls", async () => {
    renderWithProviders(<MentalrotationPreview paused />);
    expect(await model()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

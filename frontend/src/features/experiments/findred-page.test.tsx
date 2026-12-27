/**
 * The one red thing's page against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings and every equation explained; a whole run answered by the
 * digits, its practice fields not counted, a wrong answer told, its times on the model's chart; Stop; the
 * model's way through a field; the sliders; the check cases' "Set it up"; the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { formatNumber } from "@/shared/lib/format";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { FindredPage, FindredPreview } from "./findred-page";
import { PRACTICE, field, session, way } from "./simulate/findred";

const F = E.findred;
const PAGE = { things: 30, red_share: 1, look_ms: 60, start_ms: 400 };
/** The seeds the page opens with: the first run's, and the model's field. */
const RUN_SEED = 1980;
const MODEL_SEED = 2041;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const status = () => document.querySelector("p[role=status]")?.textContent ?? "";
const says = () => screen.getByTestId("model-says").textContent;
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const mean = (red: number, looks: string, ms: string, things = 30) =>
  fill(F.play.mean, { red: String(red), things: String(things), looks, ms });
/** The visitor's field, then the model's. */
const fields = () => screen.findAllByRole("img", { name: F.view_field });

beforeEach(() => {
  mockExperiments();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("the one red thing", () => {
  it("draws both fields, the chart and what was measured, every equation explained", async () => {
    renderWithProviders(<FindredPage />);
    const [mine, model] = await fields();
    expect(within(mine).getByTestId("target")).toBeInTheDocument();
    expect(within(mine).getByTestId("at")).toBeInTheDocument();
    expect(within(model).queryByTestId("at")).not.toBeInTheDocument();
    for (const name of [F.view_times, F.view_measured]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Four in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    expect(status()).toBe(F.run.status.idle);
    expect(says()).toBe(mean(30, "15.5", "1,330"));
  });

  it("times a whole run, leaves the practice out and counts a wrong answer", { timeout: 180_000 }, async () => {
    renderWithProviders(<FindredPage />);
    await fields();
    press(F.run.start);
    const trials = session(RUN_SEED, 4);
    const counted = trials.length - PRACTICE;
    for (const [k, trial] of trials.entries()) {
      const progress =
        k < PRACTICE
          ? fill(F.run.practice, { n: String(k + 1), all: String(PRACTICE) })
          : fill(F.run.progress, { n: String(k - PRACTICE + 1), all: String(counted) });
      await waitFor(() => expect(screen.getByText(progress)).toBeInTheDocument(), { timeout: 60_000 });
      await waitFor(() => expect(screen.queryByTestId("cross")).not.toBeInTheDocument(), { timeout: 60_000 });
      // An answer sooner than a tenth of a second does not count.
      await act(() => new Promise<void>((done) => setTimeout(done, 150)));
      // The first practice field and the first counted one wrong, the rest right.
      const present = trial.there !== (k === 0 || k === PRACTICE);
      act(() => {
        fireEvent.keyDown(window, { code: present ? "Digit1" : "Digit2" });
      });
    }
    await waitFor(() => expect(status()).not.toBe(F.run.status.running), { timeout: 60_000 });
    expect(
      screen.getByText(new RegExp(`${fill(F.run.wrong, { wrong: "1", all: "24" }).split(", ")[1]}$`)),
    ).toBeVisible();
    expect(screen.getAllByText(F.run.not_yet)).toHaveLength(2);
    // The model follows the colours of the run, and the run's times stand on its chart: three sizes, with a T and without.
    expect(says()).toBe(fill(F.play.one, { ms: "460" }));
    expect(screen.getAllByTestId("mine")).toHaveLength(6);
    // With other colours they cannot be compared.
    setSlider(F.play.red, "50");
    await waitFor(() => expect(screen.queryByTestId("mine")).not.toBeInTheDocument());
  });

  it("stops at once, and the model takes the colours chosen for the run", async () => {
    renderWithProviders(<FindredPage />);
    await fields();
    act(() => fireEvent.click(screen.getByRole("radio", { name: F.run.mix.half })));
    await waitFor(() => expect(says()).toBe(mean(16, "8.5", "910")));
    press(F.run.start);
    expect(screen.getByTestId("cross")).toBeInTheDocument();
    expect(status()).toBe(F.run.status.running);
    press(F.run.stop);
    expect(status()).toBe(F.run.status.idle);
    expect(screen.queryByTestId("cross")).not.toBeInTheDocument();
  });

  it("leads the model from red letter to red letter up to the T", async () => {
    let now = 0;
    let frames: FrameRequestCallback[] = [];
    vi.spyOn(performance, "now").mockImplementation(() => now);
    vi.spyOn(window, "requestAnimationFrame").mockImplementation((frame) => frames.push(frame));
    vi.spyOn(window, "cancelAnimationFrame").mockImplementation(() => {});
    const run = (count: number) =>
      act(() => {
        for (let i = 0; i < count; i++) {
          now += 50;
          const due = frames;
          frames = [];
          for (const frame of due) frame(now);
        }
      });
    renderWithProviders(<FindredPage />);
    await fields();
    const looks = way(field(PAGE, true, MODEL_SEED), MODEL_SEED).length;
    press("Start");
    // Slowed ten times a look takes 0.6 s, twelve frames.
    for (let i = 0; i < looks * 12 + 4; i++) run(1);
    expect(says()).toBe(fill(F.play.found, { looks: String(looks), ms: formatNumber(400 + 60 * looks, 0, "en") }));
    const [, model] = await fields();
    expect(within(model).getAllByTestId("seen")).toHaveLength(looks - 1);
    act(() => fireEvent.click(screen.getByRole("radio", { name: F.play.without_t })));
    expect(says()).toBe(mean(30, "15.5", "1,330"));
  });

  it("follows the sliders and sets up the check cases", async () => {
    renderWithProviders(<FindredPage />);
    await fields();
    setSlider(F.play.things, "10");
    await waitFor(() => expect(says()).toBe(mean(10, "5.5", "730", 10)));
    setSlider(F.play.look, "100");
    await waitFor(() => expect(says()).toBe(mean(10, "5.5", "950", 10)));
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[4]));
    await waitFor(() => expect(says()).toBe(fill(F.play.one, { ms: "460" })));
    act(() => fireEvent.click(buttons[0]));
    await waitFor(() => expect(says()).toBe(mean(30, "15.5", "1,330")));
  });

  it("previews the model at work, no controls", async () => {
    renderWithProviders(<FindredPreview paused />);
    const [view] = await fields();
    expect(within(view).getAllByTestId("seen")).toHaveLength(8);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

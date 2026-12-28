/**
 * The page on as many males as females against the engine's defaults (`src/test/experiments.ts`): the drawings and every equation
 * explained; the generations running, holding still, starting again; the last one; another herd; other settings, each beginning the
 * herd anew; the check cases' "Set it up"; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { formatNumber } from "@/shared/lib/format";
import { EvensexesPage, EvensexesPreview } from "./evensexes-page";
import { course, GENERATIONS, prospects, type Setup } from "./simulate/evensexes";
import { useTried } from "./tried";

const X = E.evensexes;
const P = X.play;
const PAGE: Setup = { start_pct: 20, cost: 1, fathers_pct: 10, seed: 1960 };
const fill = (text: string, values: Record<string, string>) =>
  Object.entries(values).reduce((line, [key, value]) => line.replace(`{{${key}}}`, value), text);
const n = (value: number, digits = 0) => formatNumber(value, digits, "en");
const ready = () => screen.findByRole("img", { name: X.view.herd });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
/** What the status regions say (the stat tiles have empty ones). */
const lines = () => screen.getAllByRole("status").map((element) => element.textContent);
const says = (line: string) => waitFor(() => expect(lines()).toContain(line));

/** What the line says of a generation. */
function line(generation: number, verdict: "sons" | "daughters" | "alike", change: Partial<Setup> = {}): string {
  const setup = { ...PAGE, ...change };
  const share = course(setup)[generation];
  const { son, daughter } = prospects(share, setup.cost, setup.fathers_pct);
  const values = { generation: n(generation), males: n(100 * share, 1), son: n(son, 2), daughter: n(daughter, 2) };
  return `${fill(P.status.now, values)} ${P.status[verdict]}`;
}

/** Steps the browser's frames by hand: `play(n)` plays `n` frames of a twentieth of a second. */
function frames() {
  let next: FrameRequestCallback | null = null;
  let now = 1000;
  vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => {
    next = callback;
    return 1;
  });
  vi.stubGlobal("cancelAnimationFrame", () => {
    next = null;
  });
  return (count: number) => {
    for (let i = 0; i < count; i += 1) {
      act(() => {
        const callback = next;
        next = null;
        now += 50;
        callback?.(now);
      });
    }
  };
}

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});
afterEach(() => vi.unstubAllGlobals());

describe("as many males as females", () => {
  it("shows twenty males, two of them fathers, and explains every equation", async () => {
    renderWithProviders(<EvensexesPage />);
    const drawing = await ready();
    expect(within(drawing).getAllByTestId("father")).toHaveLength(2);
    expect(within(drawing).getAllByTestId("bachelor")).toHaveLength(18);
    expect(within(drawing).getAllByTestId("female")).toHaveLength(80);
    expect(screen.getByRole("img", { name: X.view.course })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view.worth })).toBeInTheDocument();
    // Four in the model, six check cases.
    expect(legends()).toHaveLength(10);
    await says(line(0, "sons"));
  });

  it("runs on, holds still, and starts again", async () => {
    const play = frames();
    renderWithProviders(<EvensexesPage />);
    await ready();
    press(PLAY.start);
    play(21);
    press(PLAY.pause);
    const reached = [3, 4, 5, 6].map((generation) => line(generation, "sons"));
    expect(reached.some((text) => lines().includes(text))).toBe(true);
    press(PLAY.restart);
    await says(line(0, "sons"));
  });

  it("ends at the last generation", async () => {
    renderWithProviders(<EvensexesPage />);
    await ready();
    setSlider(P.generation, String(GENERATIONS));
    await says(line(GENERATIONS, "daughters"));
    expect(screen.getByRole("button", { name: PLAY.run })).toBeDisabled();
  });

  it("begins anew with another herd and with every other setting", async () => {
    renderWithProviders(<EvensexesPage />);
    const drawing = await ready();
    setSlider(P.generation, "30");
    press(P.other);
    await says(line(0, "sons", { seed: 1961 }));
    setSlider(P.start_pct, "90");
    await says(line(0, "daughters", { seed: 1961, start_pct: 90 }));
    setSlider(P.fathers_pct, "100");
    await waitFor(() => expect(within(drawing).queryByTestId("bachelor")).not.toBeInTheDocument());
    setSlider(P.cost, "2");
    await says(line(0, "daughters", { seed: 1961, start_pct: 90, fathers_pct: 100, cost: 2 }));
  });

  it("sets up the check cases, and offers no button where nothing is to be set", async () => {
    renderWithProviders(<EvensexesPage />);
    await ready();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(5);
    act(() => fireEvent.click(buttons[2]));
    const dear = { start_pct: 50, cost: 2, fathers_pct: 100 };
    const { worth } = prospects(course({ ...PAGE, ...dear })[GENERATIONS], 2, 100);
    const verdict = Math.abs(worth - 1) <= 0.1 ? "alike" : worth > 1 ? "sons" : "daughters";
    await says(line(GENERATIONS, verdict, dear));
    act(() => fireEvent.click(buttons[3]));
    await says(line(0, "sons"));
  });

  it("previews the herd, no controls", async () => {
    renderWithProviders(<EvensexesPreview paused />);
    expect(await ready()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

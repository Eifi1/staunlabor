/**
 * The page of "The first number pulls" against the engine's defaults (`src/test/experiments.ts`): the wheel covered before it is spun
 * and every equation explained; a whole run of the reader's, typed; what is no estimate; the wheel's turn on frames stepped by
 * hand; the two groups at other settings; the students by side; the check cases' "Set it up"; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { formatNumber } from "@/shared/lib/format";
import { FirstnumberPage, FirstnumberPreview } from "./firstnumber-page";
import { groups, measured, ownPull, wheel, type Setup } from "./simulate/firstnumber";
import { useTried } from "./tried";

const X = E.firstnumber;
const O = X.own;
const PAGE: Setup = { seed: 1974, people: 100, low: 10, high: 65, pull_pct: 36 };
const QUESTIONS = ["africa", "forest", "bones", "north"] as const;
const n = (value: number, digits = 0) => formatNumber(value, digits, "en");
const fill = (text: string, values: Record<string, string>) =>
  Object.entries(values).reduce((line, [key, value]) => line.replace(`{{${key}}}`, value), text);
/** The page's text with its hard spaces made plain, as the expected lines are. */
const plain = (text: string | null) => (text ?? "").replace(/\u00a0/g, " ");
const ready = () => screen.findByRole("img", { name: X.view.wheel });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
/** What the status regions say (the stat tiles have empty ones). */
const says = (line: string) =>
  waitFor(() =>
    expect(screen.getAllByRole("status").map((element) => plain(element.textContent))).toContain(plain(line)),
  );
const shows = (line: string) => waitFor(() => expect(plain(document.body.textContent)).toContain(plain(line)));

/** Types an estimate and gives it. */
function estimate(value: string) {
  act(() => fireEvent.change(screen.getByRole("textbox", { name: O.estimate }), { target: { value } }));
  press(O.take);
}

/** What the line under the two groups says. */
function line(change: Partial<Setup> = {}): string {
  const setup = { ...PAGE, ...change };
  const { low, high, index } = groups(setup);
  return fill(X.groups.shows, {
    gap: n(high.median - low.median, 1),
    apart: n(setup.high - setup.low),
    pull: n(100 * index, 1),
    set: n(setup.pull_pct, 1),
  });
}

/** Answers `prefers-reduced-motion`; every other query as a browser without it. */
function reducedMotion(asked: boolean) {
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: asked && query.includes("prefers-reduced-motion"),
    media: query,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
    addListener: () => undefined,
    removeListener: () => undefined,
  }));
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

describe("the first number pulls", () => {
  it("opens on the covered wheel, the groups and the students, every equation explained", async () => {
    renderWithProviders(<FirstnumberPage />);
    const covered = await ready();
    // No figure stands on it: it would be a first number itself.
    expect(covered.textContent).toBe("?");
    for (const name of [X.view.groups, X.view.measured, X.view.line])
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Three in the model, six check cases.
    expect(legends()).toHaveLength(9);
    await says(fill(O.status.first, { at: "1", of: "4" }));
    await shows(line());
  });

  it("takes the reader through both rounds and works out the pull", async () => {
    reducedMotion(true);
    renderWithProviders(<FirstnumberPage />);
    await ready();
    const firsts = [40, 30, 60, 50];
    for (const [at, question] of QUESTIONS.entries()) {
      await screen.findByText(O.questions[question]);
      estimate(String(firsts[at]));
    }
    const rows = firsts.map((first, at) => {
      const number = wheel(PAGE.seed, at);
      return { first, number, second: Math.round(first + (number - first) / 4) };
    });
    for (const [at, { number, second }] of rows.entries()) {
      await says(fill(O.status.ready, { at: String(at + 1), of: "4" }));
      press(O.spin);
      await says(fill(O.status.compare, { number: String(number) }));
      press(at % 2 ? O.more : O.less);
      await says(fill(O.status.second, { number: String(number) }));
      estimate(String(second));
    }
    const pull = Math.round(100 * (ownPull(rows) ?? Number.NaN));
    await says(fill(O.status.towards, { pull: String(pull) }));
    const result = screen.getByRole("img", { name: X.view.result });
    for (const question of QUESTIONS) expect(within(result).getByText(X.view.questions[question])).toBeInTheDocument();
    press(O.again);
    await says(fill(O.status.first, { at: "1", of: "4" }));
  });

  it("asks again for what is no number from 0 to 100", async () => {
    renderWithProviders(<FirstnumberPage />);
    await ready();
    for (const text of ["", "101", "-1", "many"]) {
      estimate(text);
      expect(screen.getByText(O.wrong)).toBeInTheDocument();
      await says(fill(O.status.first, { at: "1", of: "4" }));
    }
    estimate("27,6");
    await says(fill(O.status.first, { at: "2", of: "4" }));
  });

  it("turns the wheel once and shows its number only when it stands", async () => {
    reducedMotion(false);
    const play = frames();
    renderWithProviders(<FirstnumberPage />);
    await ready();
    for (let i = 0; i < 4; i += 1) estimate("50");
    press(O.spin);
    play(10);
    await says(O.status.turning);
    play(40);
    const number = String(wheel(PAGE.seed, 0));
    await says(fill(O.status.compare, { number }));
    expect(screen.getByRole("img", { name: fill(X.view.wheel_at, { number }) })).toBeInTheDocument();
  });

  it("moves the two groups with the pull, the numbers and the people", async () => {
    renderWithProviders(<FirstnumberPage />);
    await ready();
    setSlider(X.groups.pull_pct, "80");
    await shows(line({ pull_pct: 80 }));
    setSlider(X.groups.high, "90");
    await shows(line({ pull_pct: 80, high: 90 }));
    setSlider(X.groups.people, "20");
    await shows(line({ pull_pct: 80, high: 90, people: 20 }));
    press(X.groups.wheel);
    await shows(line({ pull_pct: 36.4, people: 20 }));
    press(X.groups.other);
    await shows(line({ pull_pct: 36.4, people: 20, seed: 1975 }));
  });

  it("shows the students on one side alone", async () => {
    renderWithProviders(<FirstnumberPage />);
    await ready();
    const chart = screen.getByRole("img", { name: X.view.measured });
    expect(chart.querySelectorAll("circle")).toHaveLength(8);
    act(() => fireEvent.click(screen.getByRole("radio", { name: X.students.sides.above })));
    expect(chart.querySelectorAll("circle")).toHaveLength(4);
    await shows(n(measured("above").mean, 1));
  });

  it("sets up the check cases", async () => {
    renderWithProviders(<FirstnumberPage />);
    await ready();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    await shows(line({ pull_pct: 36.4, people: 500 }));
    act(() => fireEvent.click(buttons[2]));
    await says(fill(O.status.towards, { pull: "50" }));
    act(() => fireEvent.click(buttons[4]));
    expect(screen.getByRole("img", { name: X.view.measured }).querySelectorAll("circle")).toHaveLength(4);
    act(() => fireEvent.click(buttons[5]));
    await shows(line({ pull_pct: 50, people: 500 }));
  });

  it("previews the two groups, no controls", async () => {
    renderWithProviders(<FirstnumberPreview paused />);
    expect(await screen.findByRole("img", { name: X.view.groups })).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

/**
 * Two losing games that win against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the crowd, the chart and the trick's
 * drawing, every equation explained; round naught at first, two of A and two
 * of B winning 0.0147 a round; every round at once, the crowd's mean beside
 * the expected 1.39; game B alone losing 0.0087 a round, its bad coin 38.4 %
 * over the 37.7 % at which it breaks even; game A alone losing twice ε; the
 * check cases' "Set it up", the best pattern and game B alone at ε = 0; and
 * the preview.
 *
 * The page is read for a reader who asked for reduced motion, for whom the
 * crowd does not start by itself, so no frame has to be waited for.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { ParrondoPage, ParrondoPreview } from "./parrondo-page";
import { crowdRound, crowdStart, crowdStats, type Games } from "./simulate/parrondo";
import { useTried } from "./tried";

const P = E.parrondo;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
/** The play's line under the controls: the round, then the long run. */
const status = () =>
  screen.getAllByRole("status").find((element) => element.textContent?.startsWith("Round"))?.textContent;
const scene = () => screen.findByRole("img", { name: P.view_scene });
const choose = (value: string) =>
  act(() => fireEvent.change(screen.getByRole("combobox", { name: P.play.pattern }), { target: { value } }));
const signed = (v: number) => `${v > 0 ? "+" : ""}${v.toFixed(2)}`;

beforeEach(() => {
  useTried.getState().forget();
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

describe("two losing games that win", () => {
  it("draws the crowd, the chart and the trick, every equation explained, round naught at first", async () => {
    renderWithProviders(<ParrondoPage />);
    await scene();
    expect(screen.getByRole("img", { name: P.view_chart })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: P.view_trick })).toBeInTheDocument();
    // Six in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(13);
    const start = fill(P.play.status.round, {
      n: "0",
      of: "100",
      players: "1,000",
      mean: "0.00",
      expected: "0.00",
      ahead: "0.0",
    });
    const wins = fill(P.play.status.wins, {
      pattern: P.play.short.AABB,
      rate: "0.0147",
      bad: "34.7",
      even: "37.7",
    });
    expect(status()).toBe(`${start} ${wins}`);
    expect(screen.getByText(P.model.rate_numbers)).toBeInTheDocument();
    expect(screen.getByText(P.sweet.numbers)).toBeInTheDocument();
  });

  it("plays every round at once: the crowd's mean beside the expected 1.39", async () => {
    renderWithProviders(<ParrondoPage />);
    await scene();
    act(() => fireEvent.click(screen.getByRole("button", { name: P.play.all })));
    const games: Games = { epsilon: 0.005, pattern: "AABB" };
    let crowd = crowdStart(1000, 1999);
    for (let n = 0; n < 100; n++) crowd = crowdRound(crowd, games);
    const { mean, ahead } = crowdStats(crowd);
    const end = fill(P.play.status.round, {
      n: "100",
      of: "100",
      players: "1,000",
      mean: signed(mean),
      expected: "+1.39",
      ahead: (100 * ahead).toFixed(1),
    });
    await waitFor(() => expect(status()?.startsWith(end)).toBe(true));
    expect(screen.getByRole("button", { name: P.play.all })).toBeDisabled();
    expect(screen.getByText(P.scene.done)).toBeInTheDocument();
  });

  it("game B alone tosses its bad coin 38.4 % of the time, over the 37.7 % at which it breaks even", async () => {
    renderWithProviders(<ParrondoPage />);
    await scene();
    choose("B");
    const loses = fill(P.play.status.loses_b, {
      pattern: P.play.short.B,
      rate: "0.0087",
      bad: "38.4",
      even: "37.7",
    });
    await waitFor(() => expect(status()?.endsWith(loses)).toBe(true));
    choose("A");
    const alone = fill(P.play.status.a_only, { pattern: P.play.short.A, rate: "0.0100" });
    await waitFor(() => expect(status()?.endsWith(alone)).toBe(true));
    expect(screen.getByText(P.play.no_b)).toBeInTheDocument();
  });

  it("sets up the best pattern, 0.0757 a round, and game B alone, fair at ε = 0", async () => {
    renderWithProviders(<ParrondoPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    await waitFor(() => expect(status()).toContain(`${P.play.short.ABABB} wins 0.0757`));
    act(() => fireEvent.click(buttons[0]));
    await waitFor(() => expect(status()?.endsWith(fill(P.play.status.fair, { pattern: P.play.short.B }))).toBe(true));
  });

  it("previews the crowd at play, no controls", async () => {
    renderWithProviders(<ParrondoPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

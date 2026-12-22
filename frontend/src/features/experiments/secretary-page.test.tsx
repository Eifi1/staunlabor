/**
 * When to take it against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the queue, the chart, the trick's drawing and
 * every equation explained, the first applicant the best so far; the rule
 * playing the first round to its best, the 54th; taking by hand; "Best rule"
 * at 37 and 37.1 %, and for one of the best two 34 and from the 67th a second
 * best too, 57.96 %; a thousand rounds, 372 with the best; the check cases'
 * "Set it up"; and the preview.
 *
 * The rule's play is read for a reader who asked for reduced motion, for whom
 * it plays the round out at once, so no frame has to be waited for.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { SecretaryPage, SecretaryPreview } from "./secretary-page";
import { useTried } from "./tried";

const S = E.secretary;
const P = S.play;
const fill = (line: string, values: Record<string, string | number>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, String(value)), line);
/** The play's line under the controls: the applicant now, or how the round ended. */
const status = () => screen.getAllByRole("status").find((s) => s.textContent?.includes("pplicant"))?.textContent;
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const ready = () => screen.findByRole("img", { name: S.view_queue });
/** A figure tile's text, found by its label. */
const tile = (label: string) => screen.getByText(label).closest(".\\@container")?.textContent ?? "";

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

describe("when to take it", () => {
  it("draws the queue, the chart and the trick, every equation explained, the first applicant the best so far", async () => {
    renderWithProviders(<SecretaryPage />);
    await ready();
    expect(screen.getByRole("img", { name: S.view_chart })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: S.view_trick })).toBeInTheDocument();
    // Four in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    expect(status()).toBe(`${fill(P.status.best_so_far, { k: 1, n: 100 })} ${P.status.rule_passes}`);
    expect(sliderText(P.look)).toMatch(/^10\b/);
    expect(tile(P.chance_best)).toContain("23.5");
    expect(screen.getByText(S.model.numbers)).toBeInTheDocument();
    expect(screen.getByText(S.rounds.empty)).toBeInTheDocument();
  });

  it("lets the rule play the first round: it takes the 54th, the best of all", async () => {
    renderWithProviders(<SecretaryPage />);
    await ready();
    press("Start");
    const taken = fill(P.status.taken_rule, { k: 54, place: 1, n: 100 });
    await waitFor(() => expect(status()).toBe(`${taken} ${P.status.won_best}`));
    expect(screen.getByRole("button", { name: P.take })).toBeDisabled();
    expect(screen.getByRole("button", { name: P.pass })).toBeDisabled();
    // The same round again, from its first applicant.
    press(P.again);
    await waitFor(() =>
      expect(status()).toBe(`${fill(P.status.best_so_far, { k: 1, n: 100 })} ${P.status.rule_passes}`),
    );
  });

  it("takes by hand: the first is 67th of all, the second the best so far, the best was the 54th", async () => {
    renderWithProviders(<SecretaryPage />);
    await ready();
    press(P.pass);
    expect(status()).toBe(`${fill(P.status.best_so_far, { k: 2, n: 100 })} ${P.status.rule_passes}`);
    press(P.pass);
    expect(status()).toBe(`${fill(P.status.place, { k: 3, n: 100, x: 2 })} ${P.status.rule_passes}`);
    press(P.again);
    press(P.take);
    const taken = fill(P.status.taken_you, { k: 1, place: 67, n: 100 });
    await waitFor(() => expect(status()).toBe(`${taken} ${fill(P.status.lost, { best: 54 })}`));
  });

  it("sets the best rule: 37 looked at, 37.1 %; for one of the best two 34 and from the 67th, 57.96 %", async () => {
    renderWithProviders(<SecretaryPage />);
    await ready();
    press(P.best_rule);
    await waitFor(() => expect(sliderText(P.look)).toMatch(/^37\b/));
    expect(tile(P.chance_best)).toContain("37.1");
    expect(tile(P.chance_two)).toContain("51.0");
    expect(screen.getByRole("button", { name: P.best_rule })).toBeDisabled();
    pick(P.goals.two);
    await waitFor(() => expect(sliderText(P.look_two)).toMatch(/^66\b/));
    press(P.best_rule);
    await waitFor(() => expect(sliderText(P.look)).toMatch(/^34\b/));
    expect(tile(P.best_chance_two)).toContain("58.0");
    expect(tile(P.best_look)).toContain(fill(P.best_look_two, { s: 67 }));
  });

  it("runs a thousand rounds with the best rule: 372 with the best, 37.1 % exactly", async () => {
    renderWithProviders(<SecretaryPage />);
    await ready();
    press(P.best_rule);
    press(S.rounds.run);
    await waitFor(() => expect(tile(S.rounds.best)).toContain("37.2"));
    expect(tile(S.rounds.best)).toContain(fill(S.rounds.exact, { p: "37.1" }));
    expect(tile(S.rounds.last)).toContain("38.6");
    expect(screen.getByRole("img", { name: S.view_places })).toBeInTheDocument();
  });

  it("sets up the cases: Kepler's eleven, four only looked at, then one of the best two", async () => {
    renderWithProviders(<SecretaryPage />);
    await ready();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    await waitFor(() => expect(sliderText(P.applicants)).toMatch(/^11\b/));
    expect(sliderText(P.look)).toMatch(/^4\b/);
    act(() => fireEvent.click(buttons[4]));
    await waitFor(() => expect(sliderText(P.look_two)).toMatch(/^66\b/));
    expect(screen.getByRole("radio", { name: P.goals.two })).toBeChecked();
  });

  it("previews rounds played by the best rule, no controls", async () => {
    renderWithProviders(<SecretaryPreview paused />);
    expect(await screen.findByRole("img", { name: S.view_queue })).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

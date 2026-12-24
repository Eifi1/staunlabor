/**
 * The ants on two bridges' page against a mocked engine whose answer is the
 * real engine's (`src/test/experiments.ts`): the bridge, the minutes, the
 * hundred runs and the trick's drawing, every equation explained; the empty
 * bridge; the run to its end, decided from minute 1 with 99.9 % over the short
 * branch; a new run settling on the long one; the short branch put in late
 * and the colony trapped; the linear case's "Set it up"; and the preview.
 *
 * The twin waits for its first action; once it runs, its minutes move ten
 * times as fast as real ones, so the tests read the status at the start or at
 * the run's end.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { E, legends, mockExperiments } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { AntsPage, AntsPreview } from "./ants-page";

const P = E.ants;
const S = P.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The line under the sliders: the bridge, the minute or how the run ended. */
const status = () =>
  screen.getAllByRole("status").find((element) => /branch|bridge/.test(element.textContent ?? ""))?.textContent;
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const bridge = () => screen.findByRole("img", { name: P.view_bridge });

beforeEach(() => {
  mockExperiments();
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

describe("the ants on two bridges", () => {
  it("draws the bridge, the minutes, the runs and the trick, every equation explained, the bridge empty", async () => {
    renderWithProviders(<AntsPage />);
    await bridge();
    expect(screen.getByRole("img", { name: P.view_minutes })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: P.view_runs })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: P.view_trick })).toBeInTheDocument();
    // Five in the model, two in how it is computed, five check cases.
    expect(legends()).toHaveLength(12);
    expect(status()).toBe(fill(S.start, { arm: S.arm_short }));
    expect(screen.getByText(P.model.choice_numbers)).toBeInTheDocument();
    expect(screen.getByText(P.model.late_numbers)).toBeInTheDocument();
    expect(screen.getByText(P.sweet.numbers)).toBeInTheDocument();
    // The hundred runs: 67 with four fifths or more on the short branch, beside Goss et al.'s 14.
    expect(screen.getByText(fill(P.runs.goss, { n: "14" }))).toBeInTheDocument();
    expect(within(screen.getByRole("img", { name: P.view_runs })).getByText("67")).toBeInTheDocument();
  });

  it("runs to the end: decided from minute 1, 99.9 % over the short branch", async () => {
    renderWithProviders(<AntsPage />);
    await bridge();
    press(P.play.to_end);
    await waitFor(() => expect(status()).toBe(fill(S.won, { d: "1", share: "99.9", arm: S.arm_short })));
    expect(screen.getByRole("button", { name: P.play.to_end })).toBeDisabled();
    expect(screen.getByText(P.runs.yours)).toBeInTheDocument();
  });

  it("a new run settles on the long branch from minute 2", async () => {
    renderWithProviders(<AntsPage />);
    await bridge();
    press(P.play.again);
    press(P.play.to_end);
    await waitFor(() => expect(status()).toBe(fill(S.lost, { d: "2", share: "0.4", arm: S.arm_short })));
  });

  it("with the short branch put in after 30 minutes, the long one's trail holds the colony", async () => {
    renderWithProviders(<AntsPage />);
    await bridge();
    act(() => fireEvent.click(screen.getByRole("radio", { name: P.play.late_on })));
    press(P.play.to_end);
    await waitFor(() => expect(status()).toBe(fill(S.trapped, { d: "0", share: "0.0", arm: S.arm_short })));
    expect(screen.getByText(fill(P.runs.goss, { n: "18" }))).toBeInTheDocument();
  });

  it("sets up the linear case: equal branches, n = 1, no branch settled", async () => {
    renderWithProviders(<AntsPage />);
    await bridge();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(5);
    act(() => fireEvent.click(buttons[3]));
    press(P.play.to_end);
    await waitFor(() => expect(status()).toBe(fill(S.undecided, { d: "0", share: "64.3", arm: S.arm_left })));
  });

  it("previews the page's colony, no controls", async () => {
    renderWithProviders(<AntsPreview paused />);
    expect(await bridge()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

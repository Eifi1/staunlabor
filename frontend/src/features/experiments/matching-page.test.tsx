/**
 * Who goes with whom, against a mocked engine whose defaults are the real
 * engine's (`src/test/experiments.ts`), the round and the counting themselves
 * the port's (held to the engine by `simulate.test.ts`): the drawings and every
 * equation explained; places given by tap and by key, and what the status says
 * when two would rather have each other and when it is solved; the round step by
 * step, stopped by a hand, and with the firms asking; a list changed; other
 * sizes and lists; the check cases' "Set it up"; the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { MatchingPage, MatchingPreview } from "./matching-page";

const X = E.matching;
const P = X.play;
const S = P.status;
const fill = (line: string, values: Record<string, string | number>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, String(value)), line);
const status = () =>
  screen
    .getAllByRole("status")
    .map((s) => s.textContent ?? "")
    .filter(Boolean)[0];
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const people = () => screen.findByRole("group", { name: X.view_people });
/** An apprentice by the letter, a firm by the number. */
const head = (name: string) =>
  screen.getByRole("button", { name: /\d/.test(name) ? new RegExp(`^Firm ${name}, place`) : new RegExp(`^${name}, `) });
const tap = (name: string) => act(() => fireEvent.click(head(name)));
const pair = (apprentice: string, firm: string) => {
  tap(apprentice);
  tap(firm);
};
const figure = (label: string) => screen.getByText(label).closest(".\\@container")?.textContent ?? "";
const setUp = async (index: number) => {
  const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
  expect(buttons).toHaveLength(6);
  act(() => fireEvent.click(buttons[index]));
};
const has = (apprentice: string, firm: string) =>
  expect(head(apprentice).getAttribute("aria-label")).toContain(`has the place at firm ${firm}.`);

beforeEach(() => mockExperiments());

describe("who goes with whom", () => {
  it("draws the people, the arrangements and the trick, every equation explained", async () => {
    renderWithProviders(<MatchingPage />);
    await people();
    for (const name of [X.view_placings, X.view_crowd]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Four in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    expect(status()).toBe(S.start);
    expect(screen.getByText(fill(P.count, { n: 5, all: 120, stable: 3 }))).toBeInTheDocument();
    expect(head("A")).toHaveAccessibleName(fill(X.person.apprentices_free, { name: "A", list: "1, 4, 2, 3, 5" }));
    expect(screen.getByRole("button", { name: P.clear })).toBeDisabled();
    // The trick's figures, which its words round.
    for (const place of ["5.0", "20.1"]) expect(screen.getByText(place)).toBeInTheDocument();
  });

  it("takes places by hand and names two who would rather have each other", async () => {
    renderWithProviders(<MatchingPage />);
    await people();
    pair("A", "1");
    expect(status()).toBe(fill(S.going, { missing: 4 }));
    // From the firm's side and by key; the chosen one is let go once placed.
    act(() => fireEvent.keyDown(head("4"), { key: "Enter" }));
    expect(screen.getByText(fill(P.chosen_firms, { name: "4" }))).toBeInTheDocument();
    act(() => fireEvent.keyDown(head("D"), { key: "a" }));
    act(() => fireEvent.keyDown(head("D"), { key: " " }));
    expect(screen.getByText(P.choose)).toBeInTheDocument();
    has("D", "4");
    expect(status()).toBe(fill(S.rather, { apprentice: "D", firm: "1" }));
    // The place goes to D, A is without one; a second tap parts the two.
    pair("D", "1");
    expect(head("A")).toHaveAccessibleName(/no firm yet/);
    expect(status()).toBe(fill(S.going, { missing: 4 }));
    pair("1", "D");
    expect(status()).toBe(S.start);
    // Another of the same side, and the same one again.
    tap("A");
    tap("B");
    expect(head("B")).toHaveAttribute("aria-pressed", "true");
    tap("B");
    expect(head("B")).toHaveAttribute("aria-pressed", "false");
  });

  it("knows several who would rather and an arrangement nobody upsets", async () => {
    renderWithProviders(<MatchingPage />);
    await people();
    for (const [a, f] of ["A1", "B2", "C3", "D4", "E5"].map((two) => [...two])) pair(a, f);
    expect(status()).toMatch(/^Pairs who would rather have each other: \d+\.$/);
    press(P.clear);
    for (const [a, f] of ["A4", "B2", "C5", "D1", "E3"].map((two) => [...two])) pair(a, f);
    expect(status()).toBe(S.solved);
  });

  it("asks round by round, waits, and stops when a hand goes in", async () => {
    renderWithProviders(<MatchingPage />);
    await people();
    press(P.run);
    expect(status()).toBe(fill(S.asking, { round: 1, who: "A, B, C, D, E" }));
    await waitFor(() => expect(status()).toBe(fill(S.answered, { round: 1, who: "A" })), { timeout: 60_000 });
    press("Pause");
    press(P.round);
    expect(status()).toMatch(/^Round 2, the answers are in/);
    tap("B");
    expect(screen.getByRole("button", { name: P.run })).toBeInTheDocument();
    expect(status()).toMatch(/Still without a place|would rather/);
  }, 180_000);

  it("ends with the best for whoever asks, and begins anew after that", async () => {
    renderWithProviders(<MatchingPage />);
    await people();
    for (let round = 0; round < 4; round++) press(P.round);
    expect(status()).toBe(fill(S.done, { rounds: 4, asked: 8 }));
    for (const [a, f] of ["A4", "B3", "C2", "D1", "E5"].map((two) => [...two])) has(a, f);
    expect(figure(P.place_apprentices)).toContain("1.6");
    expect(figure(P.place_firms)).toContain("3.4");
    press(P.round);
    expect(status()).toMatch(/^Round 1, /);
    act(() => fireEvent.click(screen.getByRole("radio", { name: P.sides.firms })));
    expect(status()).toBe(S.start);
    press(P.round);
    press(P.round);
    expect(status()).toBe(fill(S.done, { rounds: 2, asked: 7 }));
    expect(figure(P.place_apprentices)).toContain("3.6");
    expect(figure(P.place_firms)).toContain("1.4");
  });

  it("lets a list be changed and draws others", async () => {
    renderWithProviders(<MatchingPage />);
    await people();
    pair("A", "4");
    tap("A");
    expect(screen.getByRole("button", { name: fill(P.first_firms, { name: "1" }) })).toBeDisabled();
    press(fill(P.first_firms, { name: "5" }));
    expect(head("A")).toHaveAccessibleName(
      fill(X.person.apprentices_placed, { name: "A", other: "4", list: "5, 1, 4, 2, 3" }),
    );
    // A stays chosen until tapped again; then a firm's list.
    tap("A");
    tap("3");
    press(fill(P.first_apprentices, { name: "C" }));
    const names = () => screen.getAllByRole("button", { name: /Wishes:/ }).map((b) => b.getAttribute("aria-label"));
    const before = names();
    press(P.redraw);
    expect(names()).not.toEqual(before);
    const input = screen
      .getAllByLabelText(P.size)
      .find((e) => e.tagName === "INPUT" && e.getAttribute("type") !== "range");
    act(() => fireEvent.change(input!, { target: { value: "2" } }));
    act(() => fireEvent.blur(input!));
    expect(names()).toHaveLength(4);
  });

  it("sets up the cases", async () => {
    renderWithProviders(<MatchingPage />);
    await people();
    await setUp(4);
    await waitFor(() => expect(status()).toBe(fill(S.done, { rounds: 10, asked: 13 })));
    await setUp(5);
    await waitFor(() => expect(status()).toBe(fill(S.done, { rounds: 17, asked: 21 })));
    await setUp(1);
    await waitFor(() => expect(status()).toBe(fill(S.done, { rounds: 1, asked: 3 })));
    expect(figure(P.place_apprentices)).toContain("3.0");
    expect(screen.getByRole("radio", { name: P.sides.firms })).toBeChecked();
    expect(screen.getByText(fill(P.count, { n: 3, all: 6, stable: 3 }))).toBeInTheDocument();
  });

  it("previews the people, without the controls", async () => {
    renderWithProviders(<MatchingPreview paused />);
    await screen.findByRole("img", { name: X.view_people });
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.queryByRole("status")).toBeNull();
  });
});

/**
 * There are no half seats, against a mocked engine whose defaults are the real
 * engine's (`src/test/experiments.ts`), the sharing out itself the port's (held to the
 * engine by `simulate.test.ts`): the drawings and every equation explained; one seat
 * more that costs a list one, and the way to the next; the three rules, their tables and
 * their weaknesses; what the status says at the sliders' ends; the check cases' "Set it
 * up"; the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { E, legends, mockExperiments } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { SeatsPage, SeatsPreview } from "./seats-page";

const X = E.seats;
const P = X.play;
const S = P.status;
const fill = (line: string, values: Record<string, string | number>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, String(value)), line);
const status = () =>
  screen
    .getAllByRole("status")
    .map((s) => s.textContent?.trim() ?? "")
    .filter(Boolean)[0];
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const rule = (key: keyof typeof X.methods) =>
  act(() => fireEvent.click(screen.getByRole("radio", { name: X.methods[key] })));
const house = () => screen.findByRole("img", { name: X.view_house });
const seats = () => Number(document.querySelector("[data-seats]")?.textContent);
const marks = (what: "lost" | "outside") => document.querySelectorAll(`[data-${what}]`).length;
const set = (label: string, value: number) => {
  const input = screen
    .getAllByLabelText(label)
    .find((e) => e.tagName === "INPUT" && e.getAttribute("type") !== "range");
  act(() => fireEvent.change(input!, { target: { value: String(value) } }));
  act(() => fireEvent.blur(input!));
};
const votes = (...all: number[]) =>
  all.forEach((v, k) => set(fill(P.votes, { list: Object.values<string>(X.lists)[k] }), v));
/** A list's row in the table: its share, then its seats by the three rules. */
const row = (list: string) =>
  within(screen.getByRole("rowheader", { name: list }).closest("tr")!)
    .getAllByRole("cell")
    .map((c) => c.textContent);
const setUp = async (index: number) => {
  const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
  // Alabama, Zurich and the bias have nothing to set.
  expect(buttons).toHaveLength(3);
  act(() => fireEvent.click(buttons[index]));
};
const LOSS = fill(S.loss, { list: "Cherry", before: 20, had: 3, seats: 21, has: 2 });

beforeEach(() => mockExperiments());

describe("there are no half seats", () => {
  it("draws the council, every council and the trick, every equation explained", async () => {
    renderWithProviders(<SeatsPage />);
    await house();
    // The last two stand in the background, folded at first.
    for (const name of [X.view_sizes, X.view_states, X.view_bias, X.view_cantons])
      expect(screen.getByLabelText(name)).toBeInTheDocument();
    // Four in the background, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    expect(status()).toBe(S.fine);
    expect(seats()).toBe(20);
    expect(document.querySelectorAll("svg circle").length).toBeGreaterThanOrEqual(20);
    expect(screen.getByRole("button", { name: "Start again" })).toBeDisabled();
  });

  it("takes a seat from Cherry when the council gets one more", async () => {
    renderWithProviders(<SeatsPage />);
    await house();
    expect(row("Cherry")).toEqual(["2.53", "3", "2", "3"]);
    press(P.more);
    expect(seats()).toBe(21);
    expect(status()).toBe(LOSS);
    expect(row("Cherry")).toEqual(["2.66", "2", "2", "3"]);
    expect(screen.getByRole("img", { name: X.view_house })).toHaveTextContent("Cherry 2 ▼");
    press(P.next_loss);
    expect(status()).toBe(fill(S.loss, { list: "Cherry", before: 27, had: 4, seats: 28, has: 3 }));
    press(P.next_loss);
    press(P.next_loss);
    expect(seats()).toBe(57);
    expect(screen.getByRole("button", { name: P.next_loss })).toBeDisabled();
    press("Start again");
    expect(seats()).toBe(20);
  });

  it("shows each rule's weakness and not the other's", async () => {
    renderWithProviders(<SeatsPage />);
    await house();
    press(P.more);
    expect([marks("lost"), marks("outside")]).toEqual([4, 0]);
    rule("dhondt");
    expect([marks("lost"), marks("outside")]).toEqual([0, 7]);
    expect(status()).toBe(fill(S.above, { list: "Apple", has: 12, share: "10.92" }));
    expect(screen.getByRole("button", { name: P.next_loss })).toBeDisabled();
    rule("sainte");
    expect([marks("lost"), marks("outside")]).toEqual([0, 0]);
    expect(status()).toBe(S.fine);
  });

  it("tells shares that come out whole, lots, and too few seats", async () => {
    renderWithProviders(<SeatsPage />);
    await house();
    votes(250, 250, 250, 250);
    expect(status()).toBe(S.whole);
    press(P.more);
    expect(status()).toBe(`${S.fine} ${S.lots}`);
    // One list keeps ten votes, or there would be nothing to share out.
    votes(0, 0, 0, 0);
    expect(row("Apple")).toEqual(["21.00", "21", "21", "21"]);
    expect(status()).toBe(S.whole);
    rule("sainte");
    votes(1000, 20, 20, 20);
    set(P.seats, 28);
    expect(status()).toBe(fill(S.below, { list: "Apple", has: 25, share: "26.42" }));
  });

  it("stays between one seat and sixty", async () => {
    renderWithProviders(<SeatsPage />);
    await house();
    set(P.seats, 99);
    expect(seats()).toBe(60);
    expect(screen.getByRole("button", { name: P.more })).toBeDisabled();
    set(P.seats, 0);
    expect(seats()).toBe(1);
    expect(status()).toBe(S.fine);
  });

  it("sets up the cases", async () => {
    renderWithProviders(<SeatsPage />);
    await house();
    await setUp(0);
    await waitFor(() => expect(status()).toBe(fill(S.loss, { list: "Cherry", before: 10, had: 2, seats: 11, has: 1 })));
    await setUp(1);
    await waitFor(() => expect(row("Plum")).toEqual(["0.70", "1", "0", "1"]));
    expect(screen.getByRole("radio", { name: X.methods.dhondt })).toBeChecked();
    await setUp(2);
    await waitFor(() => expect(screen.getByRole("radio", { name: X.methods.sainte })).toBeChecked());
    expect(row("Apple")).toEqual(["3.48", "3", "4", "3"]);
  });

  it("previews the council, without the controls", async () => {
    renderWithProviders(<SeatsPreview paused />);
    await house();
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.queryByRole("status")).toBeNull();
  });
});

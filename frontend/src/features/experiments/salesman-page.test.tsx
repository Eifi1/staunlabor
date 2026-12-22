/**
 * The shortest round trip against a mocked engine whose defaults are the real
 * engine's (`src/test/experiments.ts`), the strings the port's (held to the
 * engine by `simulate.test.ts`): the views and every equation explained; a
 * string laid pin by pin, taken back and closed; the rule, the untangling and
 * the shortest trip; trying them all; the boards; the check cases' "Set it
 * up"; and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { SalesmanPage, SalesmanPreview } from "./salesman-page";
import { useTried } from "./tried";

const S = E.salesman;
const P = S.play;
const fill = (line: string, values: Record<string, string | number>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, String(value)), line);
const status = () =>
  screen
    .getAllByRole("status")
    .map((s) => s.textContent ?? "")
    .filter(Boolean)[0];
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const choose = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const town = (name: string) => screen.getByRole("button", { name: new RegExp(`^${name}(, stop \\d+)?$`) });
const lay = (...names: string[]) => names.forEach((name) => act(() => fireEvent.click(town(name))));
const ready = () => screen.findByRole("group", { name: S.view_board });
const tile = (label: string) => screen.getByText(label).closest(".\\@container")?.textContent ?? "";
const laying = (k: number, n = 10) => fill(P.status.laying, { k, n });

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

async function open() {
  renderWithProviders(<SalesmanPage />);
  await ready();
}

describe("the shortest round trip", () => {
  it("draws the board and its charts, every equation explained, no string yet", async () => {
    await open();
    for (const name of [S.view_lengths, S.view_tried, S.view_crossing, S.view_growth])
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Four in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    expect(status()).toBe(P.status.empty);
    expect(tile(S.figures.steps)).toContain("9,216");
    expect(screen.getByRole("button", { name: P.untangle })).toBeDisabled();
    expect(screen.getByText(fill(P.count, { n: 10, all: "181,440", time: "0.2 s" }))).toBeInTheDocument();
  });

  it("leads the string from pin to pin, back to one it hangs on, and off its last", async () => {
    await open();
    lay("Bern", "Basel", "Zurich");
    expect(status()).toBe(laying(3));
    expect(town("Basel")).toHaveAccessibleName(fill(S.pin_stop, { name: "Basel", k: 2 }));
    act(() => fireEvent.keyDown(town("Basel"), { key: "Enter" }));
    expect(status()).toBe(laying(2));
    lay("Basel");
    expect(status()).toBe(laying(1));
    lay("Bern");
    expect(status()).toBe(P.status.empty);
  });

  it("knows the shortest trip when it is laid by hand", async () => {
    await open();
    lay("Bern", "Lausanne", "Geneva", "Sion", "Lugano", "Chur", "St. Gallen", "Zurich", "Lucerne", "Basel");
    expect(status()).toBe(fill(P.status.shortest, { km: 768 }));
    // A pin of a closed string begins a new one there; its first takes it off.
    lay("Lugano");
    expect(status()).toBe(laying(1));
    press(P.shortest);
    lay("Zurich");
    expect(status()).toBe(P.status.empty);
  });

  it("goes to the nearest town each time, crosses itself, and is untangled in three", async () => {
    await open();
    press(P.nearest);
    expect(status()).toBe(fill(P.status.crossed, { km: 945, x: 2 }));
    expect(tile(S.figures.over)).toContain("23.1");
    for (let k = 0; k < 3; k++) press(P.untangle);
    expect(status()).toBe(fill(P.status.shortest, { km: 768 }));
    expect(screen.getByRole("button", { name: P.untangle })).toBeDisabled();
    press(P.clear);
    expect(status()).toBe(P.status.empty);
  });

  it("sticks from Lausanne through twelve towns", async () => {
    await open();
    setSlider(P.pins, 12);
    lay("Lausanne");
    press(P.nearest);
    while (!(screen.getByRole("button", { name: P.untangle }) as HTMLButtonElement).disabled) press(P.untangle);
    expect(status()).toBe(fill(P.status.stuck, { km: 897, over: "9.0" }));
  });

  it("tries every trip through four pins by itself and keeps the best", async () => {
    await open();
    setSlider(P.pins, 4);
    choose(P.speeds["1000000"]);
    press(P.try_all);
    await waitFor(() => expect(tile(S.figures.tried)).toContain("3"));
    await waitFor(() => expect(status()).toMatch(/^All 3 tried/));
    // Begun again from the first trip.
    press(P.try_all);
    await waitFor(() => expect(status()).toMatch(/^All 3 tried/));
  });

  it("offers new pins on the boards that chance makes, and a bound on the hundred", async () => {
    await open();
    expect(screen.queryByRole("button", { name: P.again })).toBeNull();
    choose(P.boards.hundred);
    press(P.nearest);
    expect(screen.queryByRole("button", { name: P.shortest })).toBeNull();
    expect(tile(S.figures.steps)).toContain(S.figures.steps_none);
    const before = tile(S.figures.string);
    press(P.again);
    press(P.nearest);
    expect(tile(S.figures.string)).not.toBe(before);
    choose(P.boards.burma);
    expect(screen.queryByRole("slider", { name: P.pins })).toBeNull();
    press(P.shortest);
    expect(status()).toBe(fill(P.status.shortest, { km: "3,323" }));
  });

  it("sets up the cases: Burma, all the ten towns' trips, and the hundred pins", async () => {
    await open();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    await waitFor(() => expect(status()).toBe(fill(P.status.shortest, { km: "3,323" })));
    act(() => fireEvent.click(buttons[1]));
    await waitFor(() => expect(status()).toBe(fill(P.status.all, { all: "181,440", km: 768 })));
    act(() => fireEvent.click(buttons[2]));
    await waitFor(() => expect(tile(S.figures.over_bound)).toContain("25.3"));
  });

  it("previews the board, without the controls", async () => {
    renderWithProviders(<SalesmanPreview paused />);
    await ready();
    expect(screen.queryByRole("slider")).toBeNull();
    expect(screen.queryByRole("button")).toBeNull();
  });
});

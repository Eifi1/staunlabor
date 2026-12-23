/**
 * The sieve of primes against a mocked engine whose defaults are the real
 * engine's (`src/test/experiments.ts`), the sieve itself the port's (held to
 * the engine by `simulate.test.ts`): the drawings and every equation explained;
 * the sieve in order, by hand and by itself; what the status says at the edges;
 * a longer and a shorter table; the list and what it lacks; the check cases'
 * "Set it up"; and the preview.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { E, legends, mockExperiments } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { PrimesPage, PrimesPreview } from "./primes-page";

const X = E.primes;
const P = X.play;
const S = P.status;
const L = X.list;
const fill = (line: string, values: Record<string, string | number>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, String(value)), line);
/** The line of the sieve, then the list's. */
const status = (card: 0 | 1) =>
  screen
    .getAllByRole("status")
    .map((s) => s.textContent ?? "")
    .filter(Boolean)[card];
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const set = (label: string, value: number) => {
  const input = screen
    .getAllByLabelText(label)
    .find((e) => e.tagName === "INPUT" && e.getAttribute("type") !== "range");
  act(() => fireEvent.change(input!, { target: { value: String(value) } }));
  act(() => fireEvent.blur(input!));
};
const ready = () => screen.findByRole("group", { name: X.view_table });
const struck = (k: number, count: number, next: number) => `${fill(S.struck, { k, count })} ${fill(S.next, { next })}`;
const done = (highest: number, count: number) => fill(S.done, { highest, count });
const onList = () =>
  within(screen.getByRole("group", { name: L.choose }))
    .getAllByRole("button", { pressed: true })
    .map((b) => b.textContent);

beforeEach(() => mockExperiments());

describe("the sieve of primes", () => {
  it("draws the table, the list and the tiles, every equation explained", async () => {
    renderWithProviders(<PrimesPage />);
    await ready();
    for (const name of [X.view_list, X.view_tiles]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Four in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    expect(status(0)).toBe(`${S.start} ${fill(S.next, { next: 2 })}`);
    // The published row of the table, and the page's own count of a million.
    expect(screen.getByText("50,847,534")).toBeInTheDocument();
    expect(screen.getByText("78,498")).toBeInTheDocument();
  });

  it("takes 2, 3, 5 and 7 in order, and is done", async () => {
    renderWithProviders(<PrimesPage />);
    await ready();
    press(P.next);
    expect(status(0)).toBe(struck(2, 49, 3));
    press(P.next);
    expect(status(0)).toBe(struck(3, 16, 5));
    press(P.next);
    press(P.next);
    expect(status(0)).toBe(`${fill(S.struck, { k: 7, count: 3 })} ${done(100, 25)}`);
    expect(screen.getByRole("button", { name: P.next })).toBeDisabled();
    press("Start again");
    expect(status(0)).toBe(`${S.start} ${fill(S.next, { next: 2 })}`);
  });

  it("strikes by hand: a composite, one that finds nothing, one whose double is off the table", async () => {
    renderWithProviders(<PrimesPage />);
    const table = await ready();
    // jsdom lays nothing out: here a unit of the drawing is a pixel, and a cell 48 wide and 40 high.
    vi.spyOn(table, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, 488, 408));
    const tap = (n: number) =>
      act(() =>
        fireEvent.click(table, {
          clientX: 4 + 48 * ((n - 1) % 10) + 24,
          clientY: 4 + 40 * Math.floor((n - 1) / 10) + 20,
        }),
      );
    tap(4);
    expect(status(0)).toBe(struck(4, 24, 2));
    tap(8);
    expect(status(0)).toBe(`${fill(S.none, { k: 8 })} ${fill(S.next, { next: 2 })}`);
    tap(97);
    expect(status(0)).toBe(`${fill(S.beyond, { k: 97 })} ${fill(S.next, { next: 2 })}`);
    // The 1 is no number to take.
    tap(1);
    expect(status(0)).toContain(fill(S.beyond, { k: 97 }));
    // The slider's way, for a keyboard: 11 after a click on nothing.
    set(P.pick, 11);
    press(P.strike);
    expect(status(0)).toBe(struck(11, 6, 2));
  });

  it("goes on when the table grows, and forgets what a shorter one no longer holds", async () => {
    renderWithProviders(<PrimesPage />);
    await ready();
    for (let i = 0; i < 4; i++) press(P.next);
    set(P.highest, 400);
    expect(status(0)).toBe(struck(7, 14, 11));
    set(P.pick, 199);
    press(P.strike);
    set(P.highest, 100);
    // 199 has gone with its cell; the four others still leave the primes alone.
    expect(status(0)).toBe(done(100, 25));
    set(P.columns, 6);
    expect(status(0)).toBe(done(100, 25));
  });

  it("runs by itself to the end, and from the start again", async () => {
    renderWithProviders(<PrimesPage />);
    await ready();
    set(P.highest, 30);
    press("Start");
    expect(status(0)).toBe(struck(2, 14, 3));
    await waitFor(() => expect(status(0)).toContain(done(30, 10)), { timeout: 60_000 });
    press("Start");
    expect(status(0)).toBe(struck(2, 14, 3));
  }, 180_000);

  it("finds a prime that the list lacks, whatever stands on it", async () => {
    renderWithProviders(<PrimesPage />);
    await ready();
    expect(onList()).toEqual(["2", "3", "5"]);
    expect(status(1)).toBe(fill(L.prime, { number: 31 }));
    for (const p of ["7", "11", "13"]) press(p);
    expect(status(1)).toBe(fill(L.split, { number: "30,031", factors: "59 · 509", found: "59 and 509" }));
    press(fill(L.add, { p: 59 }));
    expect(onList()).toContain("59");
    // Off with all of them: the empty product is 1, and 1 + 1 is 2.
    for (const p of ["2", "3", "5", "7", "11", "13", "59"]) press(p);
    expect(status(1)).toBe(fill(L.prime, { number: 2 }));
    press(L.back);
    expect(onList()).toEqual(["2", "3", "5"]);
  });

  it("names a prime found twice only once, and says when the product grows too large", async () => {
    renderWithProviders(<PrimesPage />);
    await ready();
    for (const p of ["2", "3", "5", "7"]) press(p);
    expect(status(1)).toBe(fill(L.split, { number: 8, factors: "2 · 2 · 2", found: 2 }));
    for (const p of ["2", "3", "5", "11", "13", "17", "19", "23", "29", "31"]) press(p);
    expect(screen.getByText(fill(L.full, { p: "200,560,490,131" }))).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: fill(L.add, { p: "200,560,490,131" }) })).toBeNull();
  });

  it("sets up the cases: the table up to 1000, and the list that gives 6,221,671", async () => {
    renderWithProviders(<PrimesPage />);
    await ready();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    await waitFor(() => expect(status(0)).toBe(`${fill(S.struck, { k: 31, count: 1 })} ${done(1000, 168)}`));
    act(() => fireEvent.click(buttons[5]));
    await waitFor(() => expect(status(1)).toBe(fill(L.prime, { number: "6,221,671" })));
    expect(status(0)).toContain(done(1000, 168));
  });

  it("previews the table, without the controls", async () => {
    renderWithProviders(<PrimesPreview paused />);
    await screen.findByRole("img", { name: X.view_table });
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.queryByRole("status")).toBeNull();
  });
});

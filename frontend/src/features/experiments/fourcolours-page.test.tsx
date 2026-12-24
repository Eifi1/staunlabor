/**
 * Four colours are enough, against a mocked engine whose defaults are the real
 * engine's (`src/test/experiments.ts`), the maps and the rules themselves the
 * port's (held to the engine by `simulate.test.ts`): the drawings and every
 * equation explained; painting by hand, by tap and by key; what the status says
 * at a clash, when the rule gets stuck, when a search has failed and when it is
 * done; the maps, the pot and the net; the check cases' "Set it up"; the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { E, legends, mockExperiments } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { FourColoursPage, FourColoursPreview } from "./fourcolours-page";

const X = E.fourcolours;
const P = X.play;
const S = P.status;
const C = X.cantons;
const fill = (line: string, values: Record<string, string | number>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, String(value)), line);
const status = () =>
  screen
    .getAllByRole("status")
    .map((s) => s.textContent ?? "")
    .filter(Boolean)[0];
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pot = (value: number) => {
  const input = screen
    .getAllByLabelText(P.colours)
    .find((e) => e.tagName === "INPUT" && e.getAttribute("type") !== "range");
  act(() => fireEvent.change(input!, { target: { value: String(value) } }));
  act(() => fireEvent.blur(input!));
};
const map = () => screen.findByRole("group", { name: X.view_map });
/** A country on the map, white or painted. */
const country = (name: string) =>
  within(screen.getByRole("group", { name: X.view_map })).getByRole("button", { name: new RegExp(`^${name},`) });
const tap = (name: string) => act(() => fireEvent.click(country(name)));
const painted = () =>
  within(screen.getByRole("group", { name: X.view_map }))
    .getAllByRole("button")
    .filter((b) => !b.getAttribute("aria-label")!.endsWith("not painted yet")).length;
const done = (all: number, k: number, more: string) => `${fill(S.done, { all, k })} ${more}`;
const setUp = async (index: number) => {
  const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
  expect(buttons).toHaveLength(6);
  act(() => fireEvent.click(buttons[index]));
};

beforeEach(() => mockExperiments());

describe("four colours are enough", () => {
  it("draws the map, the ring round Schwyz and the two orders, every equation explained", async () => {
    renderWithProviders(<FourColoursPage />);
    expect(within(await map()).getAllByRole("button")).toHaveLength(26);
    for (const name of [X.view_schwyz, X.view_before]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Three in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    expect(status()).toBe(S.start);
    expect(screen.getByText(fill(P.possible, { colours: 4, ways: "6,314,112" }))).toBeInTheDocument();
    expect(screen.getByText(fill(P.borders_note, { n: 26 }))).toBeInTheDocument();
  });

  it("is painted by tap and by key, tells a clash and takes a colour off again", async () => {
    renderWithProviders(<FourColoursPage />);
    await map();
    tap(C.ZH);
    expect(country(C.ZH)).toHaveAccessibleName(fill(X.country_painted, { name: C.ZH, colour: 1 }));
    expect(status()).toBe(fill(S.going, { n: 1, all: 26, k: 1 }));
    act(() => fireEvent.keyDown(country(C.ZG), { key: "Enter" }));
    expect(status()).toBe(fill(S.clash, { a: C.ZH, b: C.ZG }));
    act(() => fireEvent.keyDown(country(C.SZ), { key: " " }));
    act(() => fireEvent.keyDown(country(C.GE), { key: "a" }));
    expect(status()).toBe(fill(S.clashes, { n: 3, a: C.ZH, b: C.SZ }));
    press(fill(P.brush, { k: 2 }));
    tap(C.ZG);
    press(fill(P.brush, { k: 3 }));
    tap(C.SZ);
    expect(status()).toBe(fill(S.going, { n: 3, all: 26, k: 3 }));
    tap(C.SZ);
    expect(status()).toBe(fill(S.going, { n: 2, all: 26, k: 2 }));
    press(P.wipe);
    expect(status()).toBe(S.start);
    expect(screen.getByRole("button", { name: P.wipe })).toBeDisabled();
  });

  it("paints by itself, waits, and stops when a hand goes in", async () => {
    renderWithProviders(<FourColoursPage />);
    await map();
    press(P.paint);
    expect(status()).toBe(fill(S.going, { n: 1, all: 26, k: 1 }));
    await waitFor(() => expect(painted()).toBeGreaterThan(2), { timeout: 60_000 });
    press("Pause");
    const far = painted();
    press("Run");
    await waitFor(() => expect(painted()).toBeGreaterThan(far), { timeout: 60_000 });
    tap(C.GE);
    expect(screen.getByRole("button", { name: P.paint })).toBeInTheDocument();
    act(() => fireEvent.change(screen.getByLabelText(P.way), { target: { value: "search" } }));
    expect(screen.getByText(P.way_hints.search)).toBeInTheDocument();
  }, 180_000);

  it("wipes what the smaller pot no longer holds, and keeps the brush in it", async () => {
    renderWithProviders(<FourColoursPage />);
    await map();
    press(fill(P.brush, { k: 4 }));
    tap(C.ZH);
    pot(3);
    expect(status()).toBe(S.start);
    expect(screen.getByRole("button", { name: fill(P.brush, { k: 3 }) })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByText(fill(P.possible, { colours: 3, ways: 0 }))).toBeInTheDocument();
  });

  it("changes the map: the ring, one drawn, another drawn, with more countries", async () => {
    renderWithProviders(<FourColoursPage />);
    const net = screen.queryByRole("switch", { name: new RegExp(P.net) }) ?? (await screen.findByRole("switch"));
    act(() => fireEvent.click(net));
    act(() => fireEvent.click(screen.getByRole("radio", { name: P.maps.ring })));
    expect(within(await map()).getAllByRole("button")).toHaveLength(6);
    expect(screen.getByText(P.captions.ring)).toBeInTheDocument();
    tap("Country 1");
    tap("Country 2");
    press(P.another);
    expect(within(await map()).getAllByRole("button")).toHaveLength(20);
    const first = country("Country 1").getAttribute("d");
    press(P.another);
    expect(country("Country 1").getAttribute("d")).not.toBe(first);
    const input = screen.getAllByLabelText(P.countries).find((e) => e.getAttribute("type") !== "range");
    act(() => fireEvent.change(input!, { target: { value: "40" } }));
    act(() => fireEvent.blur(input!));
    expect(within(await map()).getAllByRole("button")).toHaveLength(40);
  });

  it("sets up the cases, painted to the end", async () => {
    renderWithProviders(<FourColoursPage />);
    await map();
    await setUp(0);
    await waitFor(() => expect(status()).toBe(done(6, 4, S.fewest)));
    expect(screen.getByText(fill(P.possible, { colours: 4, ways: 120 }))).toBeInTheDocument();
    await setUp(2);
    await waitFor(() => expect(status()).toBe(done(12, 5, S.fewer)));
    await setUp(4);
    await waitFor(() => expect(status()).toBe(done(26, 5, S.fewer)));
    await setUp(5);
    await waitFor(() => expect(status()).toBe(done(26, 4, S.fewest)));
  });

  it("gets stuck at Aargau with four colours in the constitution's order, and fails with three", async () => {
    renderWithProviders(<FourColoursPage />);
    await map();
    press(P.paint);
    await waitFor(() => expect(status()).toBe(fill(S.stuck, { a: C.AG, n: 18, colours: 4 })), { timeout: 60_000 });
    act(() => fireEvent.change(screen.getByLabelText(P.way), { target: { value: "search" } }));
    pot(3);
    press(P.paint);
    await waitFor(() => expect(status()).toContain(S.back.split("{{back}}")[0].split("}}.")[1].trim()), {
      timeout: 60_000,
    });
    await waitFor(() => expect(status()).toBe(fill(S.failed, { colours: 3 })), { timeout: 60_000 });
  }, 180_000);

  it("previews the map, without the controls", async () => {
    renderWithProviders(<FourColoursPreview paused />);
    await screen.findByRole("img", { name: X.view_map });
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.queryByRole("status")).toBeNull();
  });
});

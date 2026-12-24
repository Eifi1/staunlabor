/**
 * Seven bridges, one walk, against a mocked engine whose defaults are the real
 * engine's (`src/test/experiments.ts`), the nets and the rule themselves the
 * port's (held to the engine by `simulate.test.ts`): the drawings and every
 * equation explained; walking by tap and by key, over bridges and from place to
 * place, until it is stuck or done; the page's own walk, once over each bridge
 * and with one of them twice; building in the town and between dots; the town
 * as a net; the check cases' "Set it up"; the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { E, legends, mockExperiments } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { BridgesPage, BridgesPreview } from "./bridges-page";

const X = E.bridges;
const P = X.play;
const S = P.status;
const L = X.lands;
const B = X.sites;
const fill = (line: string, values: Record<string, string | number>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, String(value)), line);
const status = () =>
  screen
    .getAllByRole("status")
    .map((s) => s.textContent ?? "")
    .filter(Boolean)[0];
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const choose = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const sheet = () =>
  screen.queryByRole("group", { name: X.view_town }) ?? screen.getByRole("group", { name: X.view_net });
const opened = () => screen.findByRole("group", { name: X.view_town });
/** A place or a bridge of the drawing, by the beginning of its name. */
const spot = (name: string) => within(sheet()).getByRole("button", { name: new RegExp(`^${name},`) });
const tap = (...names: string[]) => names.forEach((name) => act(() => fireEvent.click(spot(name))));
const line = (a: string, b: string) => fill(X.line, { a, b });
/** A figure's tile, value and note, by its label. */
const figure = (label: string) => {
  let tile = screen.getByText(label);
  while (tile.textContent === label) tile = tile.parentElement!;
  return tile.textContent;
};
const here = (place: string, n: number, all: number) => fill(S.here, { place, n, all });
const setUp = async (index: number) => {
  const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
  expect(buttons).toHaveLength(6);
  act(() => fireEvent.click(buttons[index]));
};

beforeEach(() => mockExperiments());

describe("seven bridges, one walk", () => {
  it("draws the town, the pairs and the 372 routes, every equation explained", async () => {
    renderWithProviders(<BridgesPage />);
    // Four pieces of land and seven bridges.
    expect(within(await opened()).getAllByRole("button")).toHaveLength(11);
    expect(spot(L.n1)).toHaveAccessibleName(fill(X.place, { name: L.n1, count: 5 }));
    for (const name of [X.view_pairs, X.view_attempts]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    for (const count of ["4", "24", "88", "256"])
      expect(within(screen.getByRole("img", { name: X.view_attempts })).getAllByText(count)).not.toHaveLength(0);
    // Three in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(10);
    expect(status()).toBe(S.start);
    expect(screen.getByText(fill(P.rule.none, { n: 4 }))).toBeInTheDocument();
    expect(figure(P.odd)).toContain("4");
    expect(figure(P.ways)).toContain("0");
    expect(figure(P.twice)).toContain(fill(P.twice_note, { n: 2 }));
  });

  it("is walked by tap and by key until it is stuck, and steps back", async () => {
    renderWithProviders(<BridgesPage />);
    await opened();
    // Without a place to stand on, a bridge leads nowhere.
    tap(B.s0);
    expect(status()).toBe(S.start);
    tap(L.n2, L.n0);
    // Nothing leads from the Vorstadt to the Altstadt: the walk begins anew there.
    expect(status()).toBe(here(L.n0, 0, 7));
    tap(B.s0);
    expect(status()).toBe(here(L.n1, 1, 7));
    expect(spot(B.s0)).toHaveAccessibleName(fill(X.bridge.crossed, { name: B.s0 }));
    expect(figure(P.left)).toContain("6");
    act(() => fireEvent.keyDown(spot(B.s1), { key: "Enter" }));
    expect(status()).toBe(here(L.n0, 2, 7));
    tap(B.s2);
    expect(status()).toBe(fill(S.blocked, { place: L.n0 }));
    act(() => fireEvent.keyDown(spot(L.n3), { key: " " }));
    act(() => fireEvent.keyDown(spot(L.n2), { key: "a" }));
    expect(status()).toBe(here(L.n3, 3, 7));
    tap(L.n3);
    expect(status()).toBe(fill(S.blocked, { place: L.n3 }));
    tap(B.s6, L.n1, B.s3);
    expect(status()).toBe(fill(S.stuck, { n: 6, all: 7 }));
    press(P.back);
    expect(status()).toBe(here(L.n1, 5, 7));
    press(P.again);
    expect(status()).toBe(S.start);
    expect(screen.getByRole("button", { name: P.back })).toBeDisabled();
    tap(L.n1);
    press(P.back);
    expect(status()).toBe(S.start);
  });

  it("walks by itself through old Königsberg, one bridge twice, waits and is taken over", async () => {
    renderWithProviders(<BridgesPage />);
    await opened();
    press(P.walk);
    expect(status()).toBe(here(L.n1, 1, 7));
    press("Pause");
    press("Run");
    await waitFor(() => expect(status()).toBe(fill(S.twice, { n: 1 })), { timeout: 60_000 });
    expect(within(sheet()).getByText(/^\d·\d$/)).toBeInTheDocument();
    press(P.walk);
    await waitFor(() => expect(status()).toBe(here(L.n0, 2, 7)), { timeout: 60_000 });
    tap(L.n3);
    expect(screen.getByRole("button", { name: P.walk })).toBeInTheDocument();
    expect(status()).toBe(here(L.n3, 3, 7));
  }, 180_000);

  it("walks on from where the reader stands if that still leads to the end, and to the start if it is a round trip", async () => {
    renderWithProviders(<BridgesPage />);
    await opened();
    choose(P.nets.today);
    expect(screen.getByText(fill(P.rule.walk, { a: L.n1, b: L.n3 }))).toBeInTheDocument();
    tap(L.n1, B.s4);
    expect(figure(P.on)).toContain("2");
    press(P.walk);
    expect(status()).not.toBe(here(L.n0, 1, 5));
    await waitFor(() => expect(status()).toBe(S.done), { timeout: 60_000 });
    choose(P.nets.star);
    expect(screen.getByText(P.rule.round)).toBeInTheDocument();
    press(P.walk);
    await waitFor(() => expect(status()).toBe(S.closed), { timeout: 60_000 });
    expect(screen.getByRole("group", { name: X.view_net })).toBeInTheDocument();
    choose(P.nets.house);
    // From the ridge no walk succeeds: the page begins at a lower corner.
    tap("E");
    press(P.walk);
    expect(spot(line("A", "B"))).toHaveAccessibleName(fill(X.bridge.crossed, { name: line("A", "B") }));
  }, 180_000);

  it("builds and pulls down bridges in the town, and shows it as a net", async () => {
    renderWithProviders(<BridgesPage />);
    await opened();
    choose(P.taps.build);
    expect(status()).toBe(fill(S.build_town, { n: 7 }));
    // Ten sites, and the land is no button while one builds.
    expect(within(sheet()).getAllByRole("button")).toHaveLength(10);
    tap(B.s7);
    expect(status()).toBe(fill(S.build_town, { n: 8 }));
    expect(screen.getByText(fill(P.rule.walk, { a: L.n0, b: L.n1 }))).toBeInTheDocument();
    expect(figure(P.ways)).toContain("384");
    tap(B.s0);
    expect(spot(B.s0)).toHaveAccessibleName(fill(X.bridge.empty, { name: B.s0 }));
    expect(screen.getByText(P.rule.round)).toBeInTheDocument();
    tap(B.s1, B.s2, B.s3, B.s4);
    expect(figure(P.twice)).toContain(fill(P.twice_note, { n: 1 }));
    act(() => fireEvent.click(screen.getByRole("switch", { name: new RegExp(P.as_net) })));
    choose(P.taps.walk);
    // Turning, and turned, the circles are the places' buttons.
    await waitFor(() => expect(spot(L.n1).tagName).toBe("circle"));
    tap(L.n0);
    expect(status()).toBe(here(L.n0, 0, 3));
  });

  it("draws a net of the reader's own between six dots", async () => {
    renderWithProviders(<BridgesPage />);
    await opened();
    choose(P.nets.own);
    expect(status()).toBe(fill(S.build_net, { n: 0 }));
    expect(screen.getByRole("button", { name: P.walk })).toBeDisabled();
    tap("A");
    expect(status()).toBe(fill(S.from, { place: "A" }));
    tap("A", "A", "B");
    expect(status()).toBe(fill(S.build_net, { n: 1 }));
    tap("B", "A", "A", "B");
    expect(status()).toBe(S.taken);
    tap("C", "D");
    expect(screen.getByText(P.rule.apart)).toBeInTheDocument();
    expect(figure(P.twice)).toContain(P.twice_apart);
    tap(line("C", "D"));
    expect(status()).toBe(fill(S.build_net, { n: 2 }));
    const pairs = "AC AD AE AF BC BD BE BF CD CE CF DE DF EF".split(" ");
    pairs.forEach(([a, b]) => tap(a, b));
    expect(status()).toBe(fill(S.build_net, { n: 16 }));
    tap("C", "D");
    expect(status()).toBe(fill(S.full, { n: 16 }));
    choose(P.taps.walk);
    expect(status()).toBe(S.start);
  });

  it("says that a sheet without a bridge is empty", async () => {
    renderWithProviders(<BridgesPage />);
    await opened();
    choose(P.nets.own);
    choose(P.taps.walk);
    expect(status()).toBe(S.empty);
  });

  it("sets up the cases", async () => {
    renderWithProviders(<BridgesPage />);
    await opened();
    await setUp(1);
    await waitFor(() => expect(screen.getByText(fill(P.rule.walk, { a: "D", b: "E" }))).toBeInTheDocument());
    expect(figure(P.ways)).toContain("481,536");
    await setUp(2);
    await waitFor(() => expect(figure(P.ways)).toContain("88"));
    await setUp(3);
    await waitFor(() => expect(figure(P.ways)).toContain("2,640"));
    await setUp(4);
    await waitFor(() => expect(figure(P.ways)).toContain("12"));
    await setUp(0);
    await waitFor(() => expect(screen.getByText(fill(P.rule.none, { n: 4 }))).toBeInTheDocument());
  });

  it("previews the town, without the controls", async () => {
    renderWithProviders(<BridgesPreview paused />);
    await screen.findByRole("img", { name: X.view_town });
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.queryByRole("status")).toBeNull();
  });
});

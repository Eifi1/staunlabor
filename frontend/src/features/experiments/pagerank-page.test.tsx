/**
 * The surfer who starts over on chosen pages against a mocked engine whose
 * defaults are the real engine's (`src/test/experiments.ts`), the shares and
 * the dice the port's (held to the engine by `simulate.test.ts`): the drawings
 * and every equation explained; the shop in front with every page a start, and
 * worth nothing from the news; a page taken in; start pages chosen by hand and
 * by keyboard; the run click by click; the web of four; the check cases' "Set
 * it up"; and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { PagerankPage, PagerankPreview } from "./pagerank-page";
import { useTried } from "./tried";

const X = E.pagerank;
const P = X.play;
const S = P.status;
const T = X.figures;
const fill = (line: string, values: Record<string, string | number>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, String(value)), line);
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent ?? "")
    .filter(Boolean)[0];
const said = (where: string, page: string, share: string) => `${where} ${fill(S.front, { page, share })}`;
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
/** The button of a page of the web, whatever its share. */
const onWeb = (name: string) => screen.getByRole("button", { name: new RegExp(`^[A-J] ${name}, `) });
const choose = (name: string) => act(() => fireEvent.click(onWeb(name)));
const ready = () => screen.findByRole("group", { name: X.view_web });
const tile = (label: string) => screen.getByText(label).closest(".\\@container")?.textContent ?? "";
const fromNews = fill(S.from, { homes: X.pages.A });
const caught = fill(P.caught, { page: X.pages.C, shop: X.pages.J });
const entering = fill(T.entering, { page: X.pages.J });

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

describe("the surfer who starts over on chosen pages", () => {
  it("draws the web, the shares and the votes, every equation explained, the shop in front", async () => {
    renderWithProviders(<PagerankPage />);
    await ready();
    for (const name of [X.view_bars, X.view_votes]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Three in the model, one in how it is computed, one in the trick, six check cases.
    expect(legends()).toHaveLength(11);
    expect(status()).toBe(said(S.every, X.pages.J, "23.4"));
    expect(tile(T.restart)).toContain("6.7");
    expect(tile(entering)).toContain(fill(T.boost_and_votes, { factor: "3.6" }));
  });

  it("leaves the shop nothing seen from the news, and gives it back its place", async () => {
    renderWithProviders(<PagerankPage />);
    await ready();
    expect(screen.getByRole("button", { name: P.everywhere })).toBeDisabled();
    choose(X.pages.A);
    await waitFor(() => expect(status()).toBe(said(fromNews, X.pages.B, "21.4")));
    expect(onWeb(X.pages.A)).toHaveAttribute("aria-pressed", "true");
    expect(onWeb(X.pages.J)).toHaveAccessibleName(fill(X.page_label, { page: "J", name: X.pages.J, share: "0.0" }));
    expect(screen.getByText(fill(T.unreached, { before: 1 }))).toBeInTheDocument();
    expect(tile(T.never)).toContain("2");
    press(P.everywhere);
    await waitFor(() => expect(status()).toBe(said(S.every, X.pages.J, "23.4")));
  });

  it("lets the farm multiply again what one link from the soup brings in", async () => {
    renderWithProviders(<PagerankPage />);
    await ready();
    choose(X.pages.A);
    act(() => fireEvent.click(screen.getByRole("switch", { name: caught })));
    await waitFor(() => expect(tile(entering)).toContain("3.1"));
    expect(tile(entering)).toContain(fill(T.boost, { factor: "3.6" }));
    expect(screen.getByText(fill(T.place, { place: 5, before: 1 }))).toBeInTheDocument();
    setSlider(P.farm, 0);
    await waitFor(() => expect(tile(entering)).toContain(T.no_farm));
  });

  it("takes several start pages, by keyboard too, and drops one pressed again", async () => {
    renderWithProviders(<PagerankPage />);
    await ready();
    act(() => fireEvent.keyDown(onWeb(X.pages.G), { key: "Enter" }));
    await waitFor(() => expect(status()).toBe(said(fill(S.from, { homes: X.pages.G }), X.pages.G, "38.4")));
    choose(X.pages.B);
    await waitFor(() => expect(status()).toContain(fill(S.from, { homes: `${X.pages.B}, ${X.pages.G}` })));
    choose(X.pages.G);
    await waitFor(() => expect(status()).toBe(said(fill(S.from, { homes: X.pages.B }), X.pages.B, "45.2")));
    expect(tile(T.never)).toContain("7");
    for (const page of [X.pages.A, X.pages.C, X.pages.D]) choose(page);
    await waitFor(() => expect(status()).toContain(fill(S.many, { count: 4 })));
  });

  it("clicks on, starts over, and begins again with the same dice", async () => {
    renderWithProviders(<PagerankPage />);
    await ready();
    expect(screen.getByText(fill(T.begins, { page: X.pages.A }))).toBeInTheDocument();
    press(P.step);
    await waitFor(() => expect(screen.getByText(fill(T.followed, { page: X.pages.B }))).toBeInTheDocument());
    press(P.step);
    const farmPage = fill(T.farm_page, { page: 6 });
    await waitFor(() => expect(screen.getByText(fill(T.jumped, { page: farmPage }))).toBeInTheDocument());
    // A changed web begins the counts again.
    choose(X.pages.F);
    await waitFor(() => expect(screen.getByText(fill(T.begins, { page: X.pages.F }))).toBeInTheDocument());
  });

  it("offers the lecture's web of four, without a shop or a farm", async () => {
    renderWithProviders(<PagerankPage />);
    await ready();
    act(() => fireEvent.click(screen.getByRole("radio", { name: P.webs.four })));
    await waitFor(() => expect(screen.queryByRole("switch", { name: caught })).toBeNull());
    expect(screen.queryByText(entering)).toBeNull();
    // Only C and D, which link only to each other: level.
    choose("Page C");
    choose("Page D");
    await waitFor(() => expect(status()).toContain(fill(S.level, { count: 2, share: "50.0" })));
    act(() => fireEvent.click(screen.getByRole("radio", { name: P.webs.town })));
    await waitFor(() => expect(status()).toBe(said(S.every, X.pages.J, "23.4")));
  });

  it("sets up the check cases, the start pages with them", async () => {
    renderWithProviders(<PagerankPage />);
    await ready();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    await waitFor(() => expect(onWeb("Page A")).toHaveAccessibleName(/29\.4 %/));
    act(() => fireEvent.click(buttons[5]));
    await waitFor(() => expect(onWeb(X.pages.B)).toHaveAccessibleName(/20\.7 %/));
    act(() => fireEvent.click(buttons[3]));
    await waitFor(() => expect(onWeb(X.pages.J)).toHaveAccessibleName(/11\.1 %/));
    act(() => fireEvent.click(buttons[4]));
    await waitFor(() => expect(status()).toBe(said(S.every, X.pages.J, "23.4")));
  });

  it("previews the web, without the controls", async () => {
    renderWithProviders(<PagerankPreview paused />);
    await ready();
    expect(screen.queryByRole("slider")).toBeNull();
    expect(screen.queryByRole("button")).toBeNull();
  });
});

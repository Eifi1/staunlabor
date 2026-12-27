/**
 * The page of "Who likes what you like" against the engine's defaults (`src/test/experiments.ts`): the drawings, every equation
 * explained and the guess with who weighs most; every star turned round, which turns the guess round; a reader who cannot be
 * compared; a guess that leaves the scale; the paper's example; the check cases' "Set it up"; the town's figures; the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { formatNumber } from "@/shared/lib/format";
import { RecommenderPage, RecommenderPreview } from "./recommender-page";
import { guess, town, type Table } from "./simulate/recommender";
import { useTried } from "./tried";

const X = E.recommender;
const P = X.play;
const START = [5, 2, 4, 4, 1];
const FILMS = [X.films.space, X.films.love, X.films.heist, X.films.horror, X.films.animals];
const plain = (text: string | null) => (text ?? "").replaceAll("\u00a0", " ");
const fill = (text: string, values: Record<string, string>) =>
  Object.entries(values).reduce((line, [key, value]) => line.replace(`{{${key}}}`, value), text);
const n = (value: number, digits = 1) => formatNumber(value, digits, "en");
const starsFor = (stars: number[], table: Table = "eight") => n(guess(stars, table).stars ?? Number.NaN);
const viewOf = (told: string, others = "8") => fill(X.view, { guess: told, others });
const scene = (told = starsFor(START), others = "8") => screen.findByRole("img", { name: viewOf(told, others) });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
/** The page's own line among the status regions (the stat tiles have empty ones). */
const says = (line: string) =>
  waitFor(() =>
    expect(screen.getAllByRole("status").map((element) => plain(element.textContent))).toContain(plain(line)),
  );
const rate = (stars: number[]) => stars.forEach((star, film) => setSlider(FILMS[film], star));

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

describe("who likes what you like", () => {
  it("guesses 4.0 stars for the western, names who weighs most, every equation explained", async () => {
    renderWithProviders(<RecommenderPage />);
    expect(await scene("4.0")).toBeInTheDocument();
    await says(fill(X.status.guess, { stars: "4.0", names: "Dan" }));
    expect(screen.getByRole("img", { name: fill(X.view_pushes, { mean: "3.2", guess: "4.0" }) })).toBeInTheDocument();
    // Three in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(10);
  });

  it("turns the guess round with the stars, and goes back to the start", async () => {
    renderWithProviders(<RecommenderPage />);
    await scene();
    press(P.turn);
    expect(await scene(starsFor([1, 4, 2, 2, 5]))).toBeInTheDocument();
    await says(fill(X.status.guess, { stars: "2.0", names: "Dan" }));
    press(P.again);
    expect(await scene()).toBeInTheDocument();
  });

  it("says when nobody can be compared, all films alike or none rated", async () => {
    renderWithProviders(<RecommenderPage />);
    await scene();
    rate([3, 3, 3, 3, 3]);
    expect(await scene("?")).toBeInTheDocument();
    await says(X.status.none);
    expect(screen.getByText(X.sweet.none)).toBeInTheDocument();
    rate([0, 0, 0, 0, 0]);
    await says(X.status.none);
  });

  it("names all who weigh the same, and says when the sum leaves the scale", async () => {
    renderWithProviders(<RecommenderPage />);
    await scene();
    const stars = [5, 4, 5, 5, 5];
    const said = guess(stars, "eight");
    expect(said.value).toBeGreaterThan(5);
    rate(stars);
    expect(await scene("5.0")).toBeInTheDocument();
    const line = await waitFor(() => {
      const found = screen.getAllByRole("status").map((element) => plain(element.textContent));
      return found.find((text) =>
        text.includes(plain(fill(X.status.edge, { value: n(said.value ?? 0), stars: "5.0" }))),
      );
    });
    expect(line).toBeDefined();
    rate([2, 4, 0, 0, 0]);
    await waitFor(() =>
      expect(
        screen.getAllByRole("status").some((element) => /Ada, Ben, Cleo, Dan/.test(element.textContent ?? "")),
      ).toBe(true),
    );
  });

  it("sets up the check cases: the paper's Ken, and the strict reader", async () => {
    renderWithProviders(<RecommenderPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    expect(await scene("4.6", "3")).toBeInTheDocument();
    await says(fill(X.status.guess, { stars: "4.6", names: "Meg" }));
    expect(screen.getByText(P.paper)).toBeInTheDocument();
    act(() => fireEvent.click(buttons[4]));
    expect(await scene(starsFor([4, 2, 3, 3, 1]))).toBeInTheDocument();
    act(() => fireEvent.click(buttons[5]));
    expect(screen.getByRole("slider", { name: X.town.taste })).toHaveValue("0");
  });

  it("gives the town's typical errors for the films rated", async () => {
    renderWithProviders(<RecommenderPage />);
    await scene();
    const misses = town(1994, 0.7, 0.6);
    expect(screen.getByText(n(misses[3][2], 2))).toBeInTheDocument();
    setSlider(X.town.rated, "40");
    await waitFor(() => expect(screen.getByText(n(misses[38][2], 2))).toBeInTheDocument());
  });

  it("previews the page's reader, no controls", async () => {
    renderWithProviders(<RecommenderPreview paused />);
    expect(await scene("4.0")).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

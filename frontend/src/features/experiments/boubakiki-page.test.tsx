/**
 * Which one is Bouba?, the page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the game, the two
 * charts and the trick, every equation explained; a game played as most do, one the other way round and one on the left throughout; its
 * result in the survey's card; every line of the survey with a setting that gives it; a language chosen; a check's "Set it up"; the
 * sounds off until switched on; the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { BoubakikiPage, BoubakikiPreview } from "./boubakiki-page";
import { deal } from "./simulate/boubakiki";

const X = E.boubakiki;
const G = X.game;
const P = X.play;
/** The first game's seed, the defaults' (`bouba_kiki.EXHIBIT_SEED`). */
const ROUNDS = deal(3034);
/** Hard spaces as plain ones, on both sides. */
const plain = (text: string) => text.replace(/\u00a0/g, " ");
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
/** Whether one of the page's lines says this: the kit's tiles have status regions of their own. */
const says = (...lines: string[]) =>
  expect(screen.getAllByRole("status").map((region) => plain(region.textContent ?? ""))).toContain(
    plain(lines.join(" ")),
  );
const count = (matches: number, people: number, share: string) =>
  fill(P.status.count, { matches: String(matches), people: String(people), share });
/** The page's opening: the first round has its spiky shape at the left. */
const open = async () => {
  renderWithProviders(<BoubakikiPage />);
  await screen.findByRole("img", { name: X.view_right });
};

beforeEach(() => {
  mockExperiments();
});

describe("which one is Bouba?", () => {
  it("draws the game, both charts and the trick, every equation explained, and starts with the Thai speakers", async () => {
    await open();
    for (const name of [X.view_guessing, X.view_languages, X.view_corners]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // Two in the background, one in how it is computed, one in the trick, six check cases.
    expect(legends()).toHaveLength(10);
    says(fill(G.status.ask, { round: "1", all: "8", word: "bouba" }));
    says(count(13, 20, "65.0"), fill(P.status.chance, { guess: "13.16" }));
    expect(screen.getByRole("combobox", { name: P.language })).toHaveValue("th");
  });

  it("plays a game as most people choose, and hands the result to the survey", async () => {
    await open();
    for (const round of ROUNDS) press(round.round_left === round.sounds_round ? G.left : G.right);
    expect(screen.getByRole("img", { name: X.view_recap })).toBeInTheDocument();
    says(fill(G.status.agrees, { matches: "8", all: "8", guess: "0.4" }));
    says(count(8, 8, "100.0"), fill(P.status.beyond, { guess: "0.39" }));
    expect(screen.getByRole("button", { name: G.left })).toBeDisabled();
    press(G.again);
    says(fill(G.status.ask, { round: "1", all: "8", word: deal(3035)[0].word }));
  });

  it("says so when every word goes the other way round", async () => {
    await open();
    for (const round of ROUNDS) press(round.round_left === round.sounds_round ? G.right : G.left);
    says(fill(G.status.turned, { matches: "0", all: "8", guess: "0.4" }));
    says(count(0, 8, "0.0"), fill(P.status.chance, { guess: "100.00" }));
  });

  it("finds nothing in a game that takes the left shape throughout", async () => {
    await open();
    for (let i = 0; i < ROUNDS.length; i += 1) press(G.left);
    const matches = ROUNDS.filter((round) => round.round_left === round.sounds_round).length;
    says(fill(G.status.mixed, { matches: String(matches), all: "8" }));
  });

  it("holds other numbers against guessing, down to surveys that are too small", async () => {
    await open();
    setSlider(P.matches, 15);
    says(count(15, 20, "75.0"), fill(P.status.beyond, { guess: "2.07" }));
    setSlider(P.matches, 20);
    says(count(20, 20, "100.0"), fill(P.status.never, { guess: "0.01" }));
    setSlider(P.people, 4);
    says(count(4, 4, "100.0"), P.status.too_few);
  });

  it("takes a language's numbers", async () => {
    await open();
    act(() => fireEvent.change(screen.getByRole("combobox", { name: P.language }), { target: { value: "ro" } }));
    says(count(12, 33, "36.4"), fill(P.status.chance, { guess: "95.99" }));
  });

  it("sets up the check's three people who guess both words", async () => {
    await open();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[5]));
    says(count(3, 3, "100.0"), fill(P.status.beyond, { guess: "1.56" }));
    expect(sliderText(P.people)).toMatch(/^3\b/);
  });

  it("keeps the sounds off until they are switched on", async () => {
    await open();
    expect(screen.getByRole("switch", { name: E.play.sound })).not.toBeChecked();
    for (const name of Object.values<string>(G.noises)) expect(screen.getByRole("button", { name })).toBeDisabled();
  });

  it("previews the first word, no controls", async () => {
    renderWithProviders(<BoubakikiPreview paused />);
    expect(await screen.findByRole("img", { name: X.view_right })).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

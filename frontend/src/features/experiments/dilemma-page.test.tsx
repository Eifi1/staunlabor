/**
 * The prisoner's dilemma's page against a mocked engine whose answer is the
 * real engine's (`src/test/experiments.ts`): the game's strip, the trick's
 * scatter and two duels, every equation explained; the reader's rounds against
 * tit for tat, 14 to 14 after a cheat that is paid back; the round robin and
 * the population held until ten rounds are played, grim first with 2.71 and
 * always cheat sixth of 7, gone from generation 20; a mistake in a hundred
 * putting always cheat first with 2.35 and Pavlov at 99.7 %; a check case's
 * "Set it up"; and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, showAnswer } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { DilemmaPage, DilemmaPreview } from "./dilemma-page";
import { useTried } from "./tried";

const D = E.dilemma;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
/** Every status line on the page, as the reader reads it. */
const statuses = () => screen.getAllByRole("status").map((element) => element.textContent ?? "");
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const strip = () => screen.findByRole("img", { name: D.view_game });
const name = (s: keyof typeof D.strategy) => D.strategy[s];

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

describe("the prisoner's dilemma", () => {
  it("draws the game, the trick's scatter and duels, every equation explained, and holds the tournament", async () => {
    renderWithProviders(<DilemmaPage />);
    await strip();
    expect(screen.getByRole("img", { name: D.view_wins })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: fill(D.view_duel, { name: name("tft") }) })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: fill(D.view_duel, { name: name("wsls") }) })).toBeInTheDocument();
    // Six in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(14);
    expect(statuses()).toContain(D.play.status.start);
    expect(screen.queryByRole("img", { name: D.view_table })).not.toBeInTheDocument();
    expect(screen.getByText(D.model.mistakes_numbers)).toBeInTheDocument();
  });

  it("pays a cheat on tit for tat back in the next round: 14 to 14 after five", async () => {
    renderWithProviders(<DilemmaPage />);
    await strip();
    for (const move of ["cooperate", "cooperate", "defect", "cooperate", "cooperate"] as const) press(D.play[move]);
    await waitFor(() => expect(statuses()).toContain(fill(D.play.status.played, { n: "5", you: "14", them: "14" })));
  });

  it("lets the tournament out after ten rounds: grim first, always cheat sixth of 7 and gone by generation 20", async () => {
    renderWithProviders(<DilemmaPage />);
    await strip();
    for (let i = 0; i < 10; i++) press(D.play.cooperate);
    expect(await screen.findByRole("img", { name: D.view_table })).toBeInTheDocument();
    const lines = statuses();
    expect(lines).toContain(
      `${fill(D.tour.status_first, { name: name("grim"), score: "2.71" })} ${fill(D.tour.status_alld, { place: "6", of: "7" })}`,
    );
    expect(lines).toContain(
      `${fill(D.tour.status_leader, { g: "200", name: name("grim"), share: "27.2" })} ${fill(D.tour.status_gone, { g: "20" })}`,
    );
  });

  it("with a mistake in a hundred puts always cheat first, and Pavlov holds 99.7 %", async () => {
    renderWithProviders(<DilemmaPage />);
    await strip();
    showAnswer();
    setSlider(D.play.mistake, "1");
    await waitFor(() =>
      expect(statuses()).toContain(
        `${fill(D.tour.status_first, { name: name("alld"), score: "2.35" })} ${fill(D.tour.status_alld, { place: "1", of: "7" })}`,
      ),
    );
    expect(statuses()).toContain(
      `${fill(D.tour.status_leader, { g: "200", name: name("wsls"), share: "99.7" })} ${fill(D.tour.status_gone, { g: "56" })}`,
    );
  });

  it("sets up the single round, where always cheat grows to 21.6 % in one generation", async () => {
    renderWithProviders(<DilemmaPage />);
    await strip();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[5]));
    await waitFor(() =>
      expect(statuses()).toContain(
        `${fill(D.tour.status_leader, { g: "1", name: name("alld"), share: "21.6" })} ${fill(D.tour.status_kept, { share: "21.6" })}`,
      ),
    );
  });

  it("previews tit for tat against random, no controls", async () => {
    renderWithProviders(<DilemmaPreview paused />);
    expect(await strip()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

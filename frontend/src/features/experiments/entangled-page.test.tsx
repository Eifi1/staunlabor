/**
 * The page of the two coins that made no agreement against a mocked engine whose answer is
 * the real engine's (`src/test/experiments.ts`): the booths, the counts, the plans and the
 * dial, every equation explained; the best plan's 75 % and a worse one's 25; the entangled
 * pair's 85.4 % and what a turned filter or noise costs it; the rounds counted, the same
 * cards for another plan and new ones after a restart; the check cases' "Set it up"; the
 * preview.
 *
 * Rounds are played by the buttons, so no frame has to be waited for.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { EntangledPage, EntangledPreview } from "./entangled-page";
import { useTried } from "./tried";

const M = E.entangled;
const S = M.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
/** The play's line under the controls. */
const status = () => screen.getAllByRole("status").find((element) => element.textContent?.includes("%"))?.textContent;
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (group: string, name: string) =>
  act(() => fireEvent.click(within(screen.getByRole("radiogroup", { name: group })).getByRole("radio", { name })));
const scene = () => screen.findByRole("img", { name: M.view_scene });
const counted = (n: string, won: string, share: string) => fill(S.count, { n, won, share });

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

describe("the two coins that made no agreement", () => {
  it("draws the booths, the counts, the plans and the dial, every equation explained", async () => {
    renderWithProviders(<EntangledPage />);
    await scene();
    for (const view of [M.view_cards, M.view_share, M.view_plans, M.view_dial]) {
      expect(screen.getByRole("img", { name: view })).toBeInTheDocument();
    }
    // The laboratories stand in the background, which is folded until it is asked for.
    expect(screen.getByLabelText(M.view_labs)).toBeInTheDocument();
    // Six in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(14);
    expect(status()).toBe(S.plan_best);
    expect(screen.getByText(M.model.labs)).toBeInTheDocument();
    // Before a round is played the cards are face down.
    expect(within(await scene()).getAllByText("?")).toHaveLength(2);
  });

  it("counts a plan's rounds, and the same cards for a worse one", async () => {
    renderWithProviders(<EntangledPage />);
    await scene();
    press(M.play.hundred);
    await waitFor(() => expect(status()).toBe(`${S.plan_best} ${counted("100", "76", "76.0")}`));
    pick(M.play.right_star, M.play.tails);
    await waitFor(() => expect(status()).toBe(S.plan_best));
    pick(M.play.right_circle, M.play.tails);
    await waitFor(() => expect(status()).toBe(S.plan_worst));
    press(M.play.one);
    await waitFor(() => expect(status()).toMatch(/Played: 1, won: [01]/));
    expect(within(await scene()).queryByText("?")).not.toBeInTheDocument();
  });

  it("wins 85.4 % with the entangled pair, and less with a filter turned or with noise", async () => {
    renderWithProviders(<EntangledPage />);
    await scene();
    pick(M.play.partners, M.play.with_pair);
    await waitFor(() => expect(status()).toBe(fill(S.pair_more, { win: "85.4" })));
    for (let i = 0; i < 10; i++) press(M.play.hundred);
    const thousand = `${fill(S.pair_more, { win: "85.4" })} ${counted("1,000", "865", "86.5")} ${S.luck_small}`;
    await waitFor(() => expect(status()).toBe(thousand));
    setSlider(M.play.right_star, "22.5");
    await waitFor(() => expect(status()).toBe(fill(S.pair_less, { win: "67.7" })));
    press(M.play.best);
    await waitFor(() => expect(sliderText(M.play.right_star)).toMatch(/22\.5/));
    setSlider(M.play.purity, "71");
    await waitFor(() => expect(status()).toBe(fill(S.pair_more, { win: "75.1" })));
    setSlider(M.play.purity, "70");
    await waitFor(() => expect(status()).toBe(fill(S.pair_less, { win: "74.7" })));
  });

  it("deals new cards after a restart", async () => {
    renderWithProviders(<EntangledPage />);
    await scene();
    press(M.play.hundred);
    await waitFor(() => expect(status()).toContain("won: 76"));
    press(M.play.again);
    await waitFor(() => expect(status()).toBe(S.plan_best));
    press(M.play.hundred);
    await waitFor(() => expect(status()).toContain("Played: 100"));
    expect(status()).not.toContain("won: 76");
  });

  it("sets up Delft's 196 of 245 and the pair that only keeps up", async () => {
    renderWithProviders(<EntangledPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    const delft = `${fill(S.pair_more, { win: "80.3" })} ${counted("245", "196", "80.0")} ${fill(S.luck, { luck: "3.9" })}`;
    await waitFor(() => expect(status()).toBe(delft));
    act(() => fireEvent.click(buttons[4]));
    await waitFor(() => expect(status()).toBe(fill(S.pair_level, { win: "75.0" })));
    act(() => fireEvent.click(buttons[0]));
    await waitFor(() => expect(status()).toBe(S.plan_best));
  });

  it("previews the pair at play, no controls", async () => {
    renderWithProviders(<EntangledPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

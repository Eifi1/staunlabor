/**
 * The page "Three counts, three winners" against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings and every equation explained; the start's three winners;
 * the circle, in which nobody wins; a majority at once; the last ballot that stays; more elections by
 * lot, and fewer voters; the check cases' "Set it up"; the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { VotePage, VotePreview } from "./vote-page";

const M = E.vote;
const [mountain, lake, town] = [M.names.mountain, M.names.lake, M.names.town];
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const label = (...names: string[]) => names.join(" – ");
/** The two cards' own lines: the counts' first, then the lots'. */
const statuses = () => [...document.querySelectorAll("p[role=status]")].map((line) => line.textContent ?? "");
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const counts = () => screen.findByRole("img", { name: M.view.counts });
const panel = (k: number) => within(screen.getByTestId(`panel-${k}`));
const lots = (circles: string, elections: string, share: string, expected: string) =>
  fill(M.lots.status, { circles, elections, share, expected });
const start = `${M.play.status.three} ${fill(M.play.status.champion, { name: town })}`;

beforeEach(() => {
  mockExperiments();
});

describe("three counts, three winners", () => {
  it("counts the start's ballots to three winners, every equation explained", async () => {
    renderWithProviders(<VotePage />);
    await counts();
    expect(statuses()).toEqual([start, lots("93", "1,000", "9.3", "8.7")]);
    expect(screen.getByRole("img", { name: M.view.ballots })).toBeInTheDocument();
    expect(panel(0).getByText("8 ✓")).toBeInTheDocument();
    expect(panel(1).getByText("13 ✓")).toBeInTheDocument();
    expect(panel(1).getByText(fill(M.panel.final, { name: town }))).toBeInTheDocument();
    expect(panel(2).getByText("26 ✓")).toBeInTheDocument();
    expect(panel(3).getByText(fill(M.panel.champion, { name: town }))).toBeInTheDocument();
    // Four in the background, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
  });

  it("goes round in a circle and back to the start", async () => {
    renderWithProviders(<VotePage />);
    await counts();
    press(M.play.circle);
    const round = fill(M.play.status.circle, { a: mountain, b: lake, c: town });
    expect(statuses()[0]).toBe(`${M.play.status.tied} ${round}`);
    expect(panel(0).getByText(M.panel.tied)).toBeInTheDocument();
    expect(panel(1).getByText(M.panel.who_meets)).toBeInTheDocument();
    expect(panel(3).getByText(M.panel.circle)).toBeInTheDocument();
    press(M.play.year);
    expect(statuses()[0]).toBe(`${M.play.status.two} ${fill(M.play.status.champion, { name: mountain })}`);
    act(() => fireEvent.click(screen.getAllByRole("button", { name: DEFAULT_PLAY_CONTROLS_LABELS.restart })[0]));
    expect(statuses()[0]).toBe(start);
  });

  it("names one winner where more than half put it first", async () => {
    renderWithProviders(<VotePage />);
    await counts();
    setSlider(label(mountain, lake, town), 40);
    const one = fill(M.play.status.one, { name: mountain });
    await waitFor(() => expect(statuses()[0]).toBe(`${one} ${fill(M.play.status.champion, { name: mountain })}`));
    expect(panel(1).getByText(M.panel.at_once)).toBeInTheDocument();
  });

  it("keeps the last ballot in the box", async () => {
    renderWithProviders(<VotePage />);
    await counts();
    setSlider(label(mountain, lake, town), 0);
    setSlider(label(mountain, town, lake), 0);
    setSlider(label(lake, town, mountain), 0);
    setSlider(label(town, lake, mountain), 0);
    await waitFor(() => expect(sliderText(label(town, lake, mountain))).toMatch(/^1\b/));
    expect(within(screen.getByTestId("ballot-5")).getByText("1 ×")).toBeInTheDocument();
  });

  it("draws a thousand elections more, and begins again with other voters", async () => {
    renderWithProviders(<VotePage />);
    await counts();
    press(M.lots.more);
    expect(statuses()[1]).toContain("2,000");
    setSlider(M.lots.voters, 3);
    await waitFor(() => expect(statuses()[1]).toMatch(/1,000.*5\.6 %\.$/));
  });

  it("sets up the check cases", async () => {
    renderWithProviders(<VotePage />);
    await counts();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    await waitFor(() => expect(panel(2).getByText("109 ✓")).toBeInTheDocument());
    act(() => fireEvent.click(buttons[2]));
    await waitFor(() => expect(sliderText(M.lots.voters)).toMatch(/^3\b/));
    expect(statuses()[0]).toBe(start);
  });

  it("previews the four panels, no controls", async () => {
    renderWithProviders(<VotePreview paused />);
    const view = await counts();
    expect(within(view).getByText(M.panel.duels)).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

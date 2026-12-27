/**
 * The page of the friends of friends against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the
 * drawings, every equation explained; a friendship ended and made again, another person, the exception, the town and its sliders; a
 * check case's "Set it up"; the preview.
 *
 * Nothing moves until it is started, so no frame is waited for; the run itself is the browser phase's to look at.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { formatNumber } from "@/shared/lib/format";
import { FriendsfriendsPage, FriendsfriendsPreview } from "./friendsfriends-page";
import { circle, compare, friendsMean, lists, type NetName } from "./simulate/friendsfriends";

const X = E.friendsfriends;
const P = X.play;
const S = X.status;
const TOWN = { net: "town", uneven: 0.8, links: 80, seed: 1 } as const;
const plain = (text: string | null) => (text ?? "").replaceAll("\u00a0", " ");
const fill = (text: string, values: Record<string, string>) =>
  Object.entries(values).reduce((line, [key, value]) => line.replace(`{{${key}}}`, value), text);
const net = (people: number, links: number) =>
  screen.findByRole("img", { name: fill(X.view, { people: String(people), links: String(links) }) });
const button = (name: string) => screen.getByRole("button", { name });
const press = (name: string) => act(() => fireEvent.click(button(name)));
const choose = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
/** The page's own line among the status regions (the stat tiles have empty ones). */
const says = (line: string) =>
  waitFor(() =>
    expect(screen.getAllByRole("status").map((element) => plain(element.textContent))).toContain(plain(line)),
  );
const chosen = (own: number, theirs: number) =>
  fill(S.chosen, { own: String(own), theirs: formatNumber(theirs, 1, "en") });
const crowd = (people: number, fewer: number, more: number, same: number) =>
  fill(S.crowd, { people: String(people), fewer: String(fewer), more: String(more), same: String(same) });
/** What the page must say of a net as it starts, with its first person chosen. */
function lineOf(name: NetName, people: number) {
  const known = lists(circle({ ...TOWN, net: name }), people);
  const { fewer, more, same } = compare(known);
  return `${chosen(known[0].length, friendsMean(known, 0))} ${crowd(people, fewer, more, same)}`;
}

beforeEach(() => {
  mockExperiments();
});

describe("friends of friends", () => {
  it("draws the eight girls, five of them below their friends, every equation explained", async () => {
    renderWithProviders(<FriendsfriendsPage />);
    expect(await net(8, 10)).toBeInTheDocument();
    await says(`${chosen(1, 4)} ${crowd(8, 5, 2, 1)}`);
    expect(screen.getByRole("img", { name: X.view_marketville })).toBeInTheDocument();
    // Three in the model, six check cases.
    expect(legends()).toHaveLength(9);
    // The girls are not drawn by lot, and nothing has been changed yet.
    expect(button(P.dice)).toBeDisabled();
    expect(button(P.undo)).toBeDisabled();
  });

  it("ends a friendship, counts who is left without one apart, and takes it back", async () => {
    renderWithProviders(<FriendsfriendsPage />);
    await net(8, 10);
    press(P.end);
    expect(await net(8, 9)).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.getAllByRole("status").some((element) => plain(element.textContent).startsWith(S.nobody))).toBe(
        true,
      ),
    );
    expect(button(P.make)).toBeEnabled();
    press(P.undo);
    expect(await net(8, 10)).toBeInTheDocument();
    expect(button(P.undo)).toBeDisabled();
  });

  it("puts another person beside their friends, and nobody beside themselves", async () => {
    renderWithProviders(<FriendsfriendsPage />);
    await net(8, 10);
    setSlider(P.person, 2);
    await says(`${chosen(4, 2.75)} ${crowd(8, 5, 2, 1)}`);
    // Both sliders on the same person: no friendship to change.
    expect(button(P.make)).toBeDisabled();
    setSlider(P.other, 5);
    await waitFor(() => expect(button(P.end)).toBeEnabled());
  });

  it("names the exception where more people are above their friends than below", async () => {
    renderWithProviders(<FriendsfriendsPage />);
    await net(8, 10);
    choose(X.nets.six);
    expect(await net(6, 8)).toBeInTheDocument();
    await says(`${chosen(2, 3)} ${crowd(6, 2, 4, 0)} ${S.exception}`);
  });

  it("draws a town whose friendships the sliders change", async () => {
    renderWithProviders(<FriendsfriendsPage />);
    await net(8, 10);
    expect(screen.queryByRole("slider", { name: P.links })).not.toBeInTheDocument();
    choose(X.nets.town);
    expect(await net(40, 80)).toBeInTheDocument();
    await says(lineOf("town", 40));
    setSlider(P.links, 160);
    expect(await net(40, 160)).toBeInTheDocument();
    expect(sliderText(P.uneven)).toMatch(/80/);
    expect(button(P.dice)).toBeEnabled();
  });

  it("sets up a check case: the star", async () => {
    renderWithProviders(<FriendsfriendsPage />);
    await net(8, 10);
    // Marketville's girls have nothing to set up.
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(5);
    act(() => fireEvent.click(buttons[3]));
    expect(await net(10, 9)).toBeInTheDocument();
    await says(`${chosen(9, 1)} ${crowd(10, 9, 1, 0)}`);
  });

  it("previews the town, no controls", async () => {
    renderWithProviders(<FriendsfriendsPreview paused />);
    expect(await net(40, 80)).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

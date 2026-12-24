/**
 * The surfer who throws dice against a mocked engine whose defaults are the
 * real engine's (`src/test/experiments.ts`), the shares and the dice the port's
 * (held to the engine by `simulate.test.ts`): the views and every equation
 * explained; the run click by click and restarted; a link drawn and taken back
 * by two presses, by hand and by keyboard; boredom at its ends; the link farm;
 * the other webs; the check cases' "Set it up"; and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { SurferPage, SurferPreview } from "./surfer-page";
import { useTried } from "./tried";

const S = E.surfer;
const P = S.play;
const fill = (line: string, values: Record<string, string | number>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, String(value)), line);
const status = () =>
  screen
    .getAllByRole("status")
    .map((s) => s.textContent ?? "")
    .filter(Boolean)[0];
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
/** The button of a page of the web, whatever its share. */
const onWeb = (page: string) => screen.getByRole("button", { name: new RegExp(`^Page ${page}, share`) });
const choose = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const ready = () => screen.findByRole("group", { name: S.view_web });
const tile = (label: string) => screen.getByText(label).closest(".\\@container")?.textContent ?? "";
const lastPage = fill(S.figures.looked, { page: "K" });

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

describe("the surfer who throws dice", () => {
  it("draws the web and its charts, every equation explained, B in front", async () => {
    renderWithProviders(<SurferPage />);
    await ready();
    for (const name of [S.view_shares, S.view_near, S.view_votes, S.view_boredom])
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Four in the model, three in how it is computed, six check cases.
    expect(legends()).toHaveLength(13);
    expect(onWeb("B")).toHaveAccessibleName(fill(S.page_label, { page: "B", share: "38.4" }));
    expect(tile(fill(S.figures.first, { page: "B" }))).toContain("38.4");
    expect(tile(S.figures.back)).toContain("2.6");
    expect(tile(S.figures.rounds)).toContain("29");
    expect(tile(lastPage)).toContain(fill(S.figures.place, { place: 7, links: 0 }));
    expect(status()).toBe(fill(P.status.start, { page: "B" }));
  });

  it("clicks along a link, jumps when bored, and begins again with the same dice", async () => {
    renderWithProviders(<SurferPage />);
    await ready();
    press(P.step);
    await waitFor(() => expect(status()).toBe(fill(P.status.link, { n: 1, from: "B", to: "C" })));
    press(P.step);
    press(P.step);
    await waitFor(() => expect(status()).toBe(fill(P.status.jump, { n: 3, from: "B", to: "D" })));
    expect(tile(S.figures.clicks)).toContain(fill(S.figures.jumps, { n: 1 }));
    press(P.again);
    await waitFor(() => expect(status()).toBe(fill(P.status.start, { page: "D" })));
  });

  it("puts a link in with two presses, and the links back as they were", async () => {
    renderWithProviders(<SurferPage />);
    await ready();
    expect(screen.getByRole("button", { name: P.links_back })).toBeDisabled();
    act(() => fireEvent.click(onWeb("B")));
    await waitFor(() => expect(status()).toBe(fill(P.status.chosen, { page: "B" })));
    act(() => fireEvent.keyDown(onWeb("K"), { key: "Enter" }));
    await waitFor(() => expect(tile(lastPage)).toContain("13.3"));
    press(P.links_back);
    await waitFor(() => expect(tile(lastPage)).toContain("1.6"));
    // The same page twice: nothing is drawn.
    act(() => fireEvent.click(onWeb("C")));
    act(() => fireEvent.click(onWeb("C")));
    expect(screen.getByRole("button", { name: P.links_back })).toBeDisabled();
  });

  it("shares the time between B and C if never bored, and evenly if always", async () => {
    renderWithProviders(<SurferPage />);
    await ready();
    setSlider(P.d, 1);
    await waitFor(() => expect(onWeb("C")).toHaveAccessibleName(/share 50\.0 %/));
    expect(tile(S.figures.rounds)).toContain(S.figures.rounds_never);
    setSlider(P.d, 0);
    await waitFor(() => expect(onWeb("K")).toHaveAccessibleName(/share 9\.1 %/));
  });

  it("brings the last page to the front with six farm pages, whose links stay as they are", async () => {
    renderWithProviders(<SurferPage />);
    await ready();
    setSlider(fill(P.farm, { page: "K" }), 6);
    await waitFor(() => expect(tile(fill(S.figures.first, { page: "K" }))).toContain("21.4"));
    act(() => fireEvent.click(onWeb("K")));
    act(() => fireEvent.click(onWeb("A")));
    expect(screen.getByRole("button", { name: P.links_back })).toBeDisabled();
  });

  it("offers a web of three and a ring, every page of the ring alike", async () => {
    renderWithProviders(<SurferPage />);
    await ready();
    choose(P.networks.ring);
    await waitFor(() => expect(onWeb("F")).toHaveAccessibleName(/share 16\.7 %/));
    choose(P.networks.three);
    await waitFor(() => expect(screen.queryByRole("button", { name: /^Page D, share/ })).toBeNull());
  });

  it("sets up the cases: the farm on the ring, then a hundred thousand clicks", async () => {
    renderWithProviders(<SurferPage />);
    await ready();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    await waitFor(() => expect(tile(fill(S.figures.first, { page: "F" }))).toContain("41.7"));
    act(() => fireEvent.click(buttons[5]));
    await waitFor(() => expect(status()).toBe(fill(P.status.run, { n: "100,000", wrong: "0.2" })));
    expect(screen.getByRole("button", { name: P.step })).toBeDisabled();
  });

  it("previews the web, without the controls", async () => {
    renderWithProviders(<SurferPreview paused />);
    await ready();
    expect(screen.queryByRole("slider")).toBeNull();
    expect(screen.queryByRole("button")).toBeNull();
  });
});

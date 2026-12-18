/**
 * The birthday paradox against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the calendar, the trick's chart and
 * every equation explained, an empty room first; people let in as the port
 * draws them (held to the engine by `simulate.test.ts`), the first room's
 * match, person 25 with person 3 on 23 October; "Even odds" at 23, 88 and 253,
 * and three from 87 with real births; a thousand rooms; the check cases' "Set
 * it up"; and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { BirthdayPage, BirthdayPreview } from "./birthday-page";
import cases from "./simulate/engine-cases.json";
import { useTried } from "./tried";

const B = E.birthday;
const P = B.play;
const fill = (line: string, values: Record<string, string | number>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, String(value)), line);
/** The line under the calendar. */
const status = () => screen.getAllByRole("status").find((s) => s.textContent?.length)?.textContent;
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const ready = () => screen.findByRole("img", { name: B.view_calendar });
/** A figure tile's text, found by its label. */
const tile = (label: string) => screen.getByText(label).closest(".\\@container")?.textContent ?? "";

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

describe("the birthday paradox", () => {
  it("draws the calendar and the trick's chart, every equation explained, and starts with an empty room", async () => {
    renderWithProviders(<BirthdayPage />);
    await ready();
    // Five in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(13);
    expect(status()).toBe(P.status.empty);
    expect(screen.getByText(B.model.numbers)).toBeInTheDocument();
    expect(screen.getByText(B.sweet.trick)).toBeInTheDocument();
    expect(screen.getByText(B.rooms.empty)).toBeInTheDocument();
  });

  it("lets people in as the engine draws them: the first room's match is person 25 with person 3 on 23 October", async () => {
    renderWithProviders(<BirthdayPage />);
    await ready();
    press(P.ten_more);
    press(P.ten_more);
    press(P.one_more);
    expect(status()).toBe(fill(P.status.none_pair, { people: 21 }));
    const first = cases.birthday.kinds[0].matches.find((m) => m.seed === 1939)!.match!;
    expect([first.people, first.day, first.earlier]).toEqual([25, 296, [2]]);
    press(P.to_match);
    await waitFor(() => expect(status()).toBe(fill(P.status.match_pair, { who: 25, date: "23 October", earlier: 3 })));
    expect(sliderText(P.people)).toMatch(/^25\b/);
    expect(screen.getByRole("button", { name: P.to_match })).toBeDisabled();
  });

  it("fills the room to even odds: 23 for two, 88 for three, 253 others for yours, and three from 87 with real births", async () => {
    renderWithProviders(<BirthdayPage />);
    await ready();
    press(P.even);
    await waitFor(() => expect(sliderText(P.people)).toMatch(/^23\b/));
    expect(screen.getByText("50.73")).toBeInTheDocument();
    expect(tile(P.comparisons.pair)).toContain("253");
    pick(P.variants.triple);
    press(P.even);
    await waitFor(() => expect(sliderText(P.people)).toMatch(/^88\b/));
    expect(screen.getByText("51.11")).toBeInTheDocument();
    pick(P.births_of.real);
    press(P.even);
    await waitFor(() => expect(sliderText(P.people)).toMatch(/^87\b/));
    pick(P.variants.you);
    pick(P.births_of.even);
    press(P.even);
    await waitFor(() => expect(sliderText(P.others)).toMatch(/^253\b/));
    expect(screen.getByText("50.05")).toBeInTheDocument();
  });

  it("runs a thousand rooms from the first room on: their first match at 25.02 on average, 24.62 exactly", async () => {
    renderWithProviders(<BirthdayPage />);
    await ready();
    press(B.rooms.run);
    await waitFor(() => expect(screen.getByText("25.02")).toBeInTheDocument());
    expect(screen.getByText("24.62")).toBeInTheDocument();
    expect(screen.getByText("48.7")).toBeInTheDocument();
    expect(screen.getByText("1,000")).toBeInTheDocument();
  });

  it("sets up the cases: three on one day at 88, then the thousand rooms", async () => {
    renderWithProviders(<BirthdayPage />);
    await ready();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    await waitFor(() => expect(sliderText(P.people)).toMatch(/^88\b/));
    expect(screen.getByRole("radio", { name: P.variants.triple })).toBeChecked();
    act(() => fireEvent.click(buttons[5]));
    await waitFor(() => expect(screen.getByText("25.02")).toBeInTheDocument());
    expect(screen.getByRole("radio", { name: P.variants.pair })).toBeChecked();
  });

  it("previews a room filling, no controls", async () => {
    renderWithProviders(<BirthdayPreview paused />);
    expect(await screen.findByRole("img", { name: B.view_calendar })).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

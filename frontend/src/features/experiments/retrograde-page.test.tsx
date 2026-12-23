/**
 * The planet that turns back, the page against a mocked engine whose answer is
 * the real engine's (`src/test/experiments.ts`): the orbits, the sky and the
 * trick drawn, every equation explained; Mars on its way east in October 2026,
 * standing still, going back, overtaken, going back still and east again, by
 * hand; the loop after and the one before; Venus, who overtakes; the ends of
 * the engine's days; a check case's "Set it up"; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { RetrogradePage, RetrogradePreview } from "./retrograde-page";

const R = E.retrograde;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const orbits = () => screen.findByRole("img", { name: R.view_orbits });
/** The play's day, not the trick's: the first slider of that name. */
const day = (value: number) => {
  const slider = screen.getAllByRole("slider", { name: R.play.day })[0];
  act(() => fireEvent.change(slider, { target: { value: String(value) } }));
};
/** Whether the status line says exactly this. */
const says = (key: keyof typeof R.play.status, values: Record<string, string> = {}) => {
  const line = fill(R.play.status[key], { planet: "Mars", ...values });
  return screen.getAllByRole("status").some((element) => element.textContent === line);
};
const shows = (text: string) => screen.queryAllByText(text).length > 0;

beforeEach(() => {
  mockExperiments();
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: query === "(prefers-reduced-motion: reduce)",
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  }));
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("the planet that turns back", () => {
  it("draws the orbits, the sky and the trick, every equation explained, Mars going east", async () => {
    renderWithProviders(<RetrogradePage />);
    await orbits();
    expect(screen.getByRole("img", { name: R.view_sky })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: R.view_trick })).toBeInTheDocument();
    // Four in the background, one in how it is computed, one in the trick, six check cases.
    expect(legends()).toHaveLength(12);
    expect(shows("12 October 2026")).toBe(true);
    expect(says("before", { turn: "10 January 2027" })).toBe(true);
    // Eighty-one days and 19.5° back, 73 days on circles, as near as 0.68 au.
    for (const figure of ["81", "19.5", "73", "0.68"]) expect(shows(figure)).toBe(true);
    // Leo's brightest star stands in the picture.
    expect(screen.getByText(R.stars.regulus)).toBeInTheDocument();
  });

  it("moved by hand it stands still, goes back, is overtaken and goes east again", async () => {
    renderWithProviders(<RetrogradePage />);
    await orbits();
    day(-40);
    await waitFor(() => expect(says("still")).toBe(true));
    day(-20);
    await waitFor(() => expect(says("closing_outside", { middle: "19 February 2027" })).toBe(true));
    day(0);
    await waitFor(() => expect(says("passing_outside")).toBe(true));
    day(20);
    await waitFor(() => expect(says("leaving_outside", { end: "1 April 2027" })).toBe(true));
    day(100);
    await waitFor(() => expect(says("after")).toBe(true));
  });

  it("goes on to the loop after and back to the one before", async () => {
    renderWithProviders(<RetrogradePage />);
    await orbits();
    press(R.play.after);
    await waitFor(() => expect(says("before", { turn: "14 February 2029" })).toBe(true));
    press(R.play.before);
    await waitFor(() => expect(says("before", { turn: "10 January 2027" })).toBe(true));
  });

  it("ends where the engine's days end", async () => {
    renderWithProviders(<RetrogradePage />);
    await orbits();
    for (let k = 0; k < 9; k += 1) press(R.play.after);
    await waitFor(() => expect(screen.getByRole("button", { name: R.play.after })).toBeDisabled());
    expect(screen.getByRole("button", { name: R.play.before })).toBeEnabled();
  });

  it("lets Venus overtake the earth, on the sun's side", async () => {
    renderWithProviders(<RetrogradePage />);
    await orbits();
    act(() => fireEvent.click(screen.getByText(R.planets.venus, { selector: "button, button *, label, label *" })));
    day(-10);
    const venus = { planet: "Venus", middle: "24 October 2026" };
    await waitFor(() => expect(says("closing_inside", venus)).toBe(true));
    day(0);
    await waitFor(() => expect(says("passing_inside", venus)).toBe(true));
    day(10);
    await waitFor(() => expect(says("leaving_inside", { planet: "Venus", end: "14 November 2026" })).toBe(true));
  });

  it("moves the trick's day by hand, apart from the play's", async () => {
    renderWithProviders(<RetrogradePage />);
    await orbits();
    const slider = screen.getAllByRole<HTMLInputElement>("slider", { name: R.play.day })[1];
    act(() => fireEvent.change(slider, { target: { value: "30" } }));
    await waitFor(() => expect(slider.value).toBe("30"));
    expect(says("before", { turn: "10 January 2027" })).toBe(true);
  });

  it("sets up a case: the opposition's day", async () => {
    renderWithProviders(<RetrogradePage />);
    await orbits();
    press(R.play.after);
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    await waitFor(() => expect(says("passing_outside")).toBe(true));
    expect(shows("19 February 2027")).toBe(true);
  });

  it("previews the orbits, no controls", async () => {
    renderWithProviders(<RetrogradePreview paused />);
    expect(await orbits()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

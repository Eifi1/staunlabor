/**
 * The sunspots' page against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; the lag after 27 days; a round
 * further; a lap; both spots on the equator; the view from the stars; the check cases' "Set it up"; and
 * the preview.
 *
 * Read for a reader who asked for reduced motion, so the sun stands still.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { SunspotsPage, SunspotsPreview } from "./sunspots-page";

const X = E.sunspots;
const P = X.play;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
/** Types `value` into a slider's number. */
const typeIn = (name: string, unit: string, value: string) => {
  const box = screen.getByRole("textbox", { name: `${name} (${unit})` });
  act(() => fireEvent.change(box, { target: { value } }));
  act(() => fireEvent.blur(box));
};
const sun = () => screen.findByRole("img", { name: X.view_sun });

beforeEach(() => {
  mockExperiments();
  // jsdom has no matchMedia; here it answers as a reader's browser who asked for reduced motion.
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

describe("the sun that laps itself", () => {
  it("draws the sun, the curve and the steps, every equation explained, 19° apart after 27 days", async () => {
    renderWithProviders(<SunspotsPage />);
    expect(await sun()).toHaveTextContent(fill(X.view.day, { n: "27" }));
    for (const name of [X.view_chart, X.view_above]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Three in the model, one in how it is computed, one in the trick, six check cases.
    expect(legends()).toHaveLength(11);
    expect(screen.getByText(fill(P.status.behind, { day: "27", lat: "30", lag: "19" }))).toBeInTheDocument();
  });

  it("goes on to the end of the equator's round, where the lag has grown", async () => {
    renderWithProviders(<SunspotsPage />);
    await sun();
    press(P.round);
    expect(screen.getByText(fill(P.status.behind, { day: "53", lat: "30", lag: "38" }))).toBeInTheDocument();
    press(P.round);
    expect(screen.getByText(fill(P.status.behind, { day: "80", lat: "30", lag: "57" }))).toBeInTheDocument();
  });

  it("says when the equator's spot has lapped the other, and offers no round past the last day", async () => {
    renderWithProviders(<SunspotsPage />);
    await sun();
    typeIn(P.day, P.days_unit, "600");
    expect(screen.getByText(fill(P.status.lapped, { day: "600", lat: "30", lag: "66" }))).toBeInTheDocument();
    expect(screen.getByRole("button", { name: P.round })).toBeDisabled();
  });

  it("says that the lap is just happening while the lag rounds to a whole round", async () => {
    renderWithProviders(<SunspotsPage />);
    await sun();
    typeIn(P.day, P.days_unit, "507");
    expect(screen.getByText(fill(P.status.lapping, { day: "507", lat: "30" }))).toBeInTheDocument();
    typeIn(P.day, P.days_unit, "506");
    expect(screen.getByText(fill(P.status.behind, { day: "506", lat: "30", lag: "359" }))).toBeInTheDocument();
  });

  it("keeps two spots on the equator together, which never lap each other", async () => {
    renderWithProviders(<SunspotsPage />);
    await sun();
    typeIn(P.latitude, "°", "0");
    expect(screen.getByText(P.status.same)).toBeInTheDocument();
    expect(screen.getByText(P.never)).toBeInTheDocument();
  });

  it("is seen from the stars with the same lag", async () => {
    renderWithProviders(<SunspotsPage />);
    await sun();
    act(() => fireEvent.click(screen.getByRole("radio", { name: P.from_stars })));
    expect(screen.getByText(fill(P.status.behind, { day: "27", lat: "30", lag: "19" }))).toBeInTheDocument();
  });

  it("sets a check case up: its spot, its day and from where the sun is seen", async () => {
    renderWithProviders(<SunspotsPage />);
    await sun();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    expect(screen.getByRole("radio", { name: P.from_stars })).toBeChecked();
    expect(sliderText(P.latitude)).toMatch(/^0\b/);
    act(() => fireEvent.click(buttons[3]));
    expect(screen.getByRole("radio", { name: P.from_earth })).toBeChecked();
    expect(screen.getByText(fill(P.status.lapped, { day: "600", lat: "40", lag: "344" }))).toBeInTheDocument();
    act(() => fireEvent.click(buttons[4]));
    expect(screen.getByText(fill(P.status.lapped, { day: "508", lat: "30", lag: "1" }))).toBeInTheDocument();
  });

  it("previews the sun, no controls", async () => {
    renderWithProviders(<SunspotsPreview paused />);
    expect(await sun()).toHaveTextContent(fill(X.view.day, { n: "80" }));
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

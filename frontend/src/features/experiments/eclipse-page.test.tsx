/**
 * The page of the shadow that mostly misses against a mocked engine whose
 * answer is the real engine's (`src/test/experiments.ts`): the scene, the
 * chart of 26 new moons and the trick's two drawings, every equation
 * explained; the new moon of January 2027, whose shadow misses; "Finsternis"
 * to the annular eclipse of February and on to the total one of August; the
 * year and the new moon chosen; a path without a tilt; the check cases' "Set
 * it up"; and the preview.
 *
 * The twin starts paused here (the test asks for reduced motion), so the
 * shadow stands where it is nearest the earth.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { EclipsePage, EclipsePreview } from "./eclipse-page";

const P = E.eclipse;
const S = P.play.status;
const fill = (line: string, values: Record<string, string> = {}) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The page's date in English: the site's locale is `en-GB`, its months spelt out. */
const day = (year: number, month: number, date: number) =>
  new Intl.DateTimeFormat("en-GB", { dateStyle: "long", timeZone: "UTC" }).format(Date.UTC(year, month - 1, date));
const said = (line: string, values?: Record<string, string>) =>
  waitFor(() => expect(screen.getByText(fill(line, values))).toBeInTheDocument());
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const scene = () => screen.findByRole("img", { name: P.view_scene });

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

describe("the shadow that mostly misses", () => {
  it("draws the shadow, the chart and the trick, every equation explained", async () => {
    renderWithProviders(<EclipsePage />);
    await scene();
    const chart = screen.getByRole("img", { name: P.view_chart });
    expect(chart.querySelector("polyline")?.getAttribute("points")?.split(" ")).toHaveLength(26);
    expect(screen.getByRole("img", { name: P.view_side })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: P.view_bars })).toBeInTheDocument();
    // Five in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(13);
    await said(S.south, { date: day(2027, 1, 7), radii: "3.19" });
    expect(screen.getByText(P.model.umbra_numbers)).toBeInTheDocument();
    expect(screen.getByText(P.sweet.numbers)).toBeInTheDocument();
  });

  it("jumps to the annular eclipse of February 2027, then to the total one of August", async () => {
    renderWithProviders(<EclipsePage />);
    await scene();
    press(P.play.eclipse);
    await said(S.annular, { date: day(2027, 2, 6) });
    press(P.play.eclipse);
    await said(S.total, { date: day(2027, 8, 2) });
  });

  it("goes to the year and the new moon chosen", async () => {
    renderWithProviders(<EclipsePage />);
    await scene();
    setSlider(P.play.year, "2081");
    // The first new moon of the year, as in 2027; the ninth is that of 3 September.
    setSlider(P.play.moon, "9");
    await said(S.total, { date: day(2081, 9, 3) });
  });

  it("brings an eclipse at the new moon that missed once the path is not tilted", async () => {
    renderWithProviders(<EclipsePage />);
    await scene();
    setSlider(P.play.tilt, "0");
    await said(S.annular, { date: day(2027, 1, 7) });
    expect(screen.getByText(P.play.middle)).toBeInTheDocument();
  });

  it("sets up the eclipse of August 2026", async () => {
    renderWithProviders(<EclipsePage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[2]));
    await said(S.total, { date: day(2026, 8, 12) });
  });

  it("previews the shadow going past, no controls", async () => {
    renderWithProviders(<EclipsePreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

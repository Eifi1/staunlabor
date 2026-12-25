/**
 * The noon sun's page against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the sky, the chart and the trick, every equation explained; the sundial's
 * error on two days; the tilt alone, the ellipse alone and Mars by their buttons; the whole year and its
 * start again; the check cases' "Set it up"; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { AnalemmaPage, AnalemmaPreview } from "./analemma-page";
import { dateText } from "./analemma-views";

const X = E.analemma;
const S = X.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent)
    .join(" ");
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const sky = () => screen.findByRole("img", { name: X.view_sky });
/** The suns in the sky's panel and in the stretched one: a photo a week in each, and today's. */
const suns = (drawing: HTMLElement) => drawing.querySelectorAll("circle").length;
const EIGHT = fill(S.eight_above, { deg: "9.0" });

beforeEach(() => {
  mockExperiments();
  // Nothing moves by itself: what is read here does not wait for a frame.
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

describe("the figure eight of the noon sun", () => {
  it("draws the sky, the chart and the trick, every equation explained, the first photo taken", async () => {
    renderWithProviders(<AnalemmaPage />);
    expect(suns(await sky())).toBe(4);
    expect(screen.getByRole("img", { name: X.view_chart })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_trick })).toBeInTheDocument();
    // Six in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(13);
    expect(status()).toContain(fill(S.behind, { date: dateText(0, "en-GB"), time: "11:57", min: "3.3", deg: "0.8" }));
    expect(status()).toContain(EIGHT);
  });

  it("has the sundial a quarter of an hour behind in February, ahead in November and right in April", async () => {
    renderWithProviders(<AnalemmaPage />);
    await sky();
    setSlider(X.play.day, 42);
    expect(status()).toContain(fill(S.behind, { date: dateText(42, "en-GB"), time: "11:46", min: "14.2", deg: "3.5" }));
    setSlider(X.play.day, 306);
    expect(status()).toContain(fill(S.ahead, { date: dateText(306, "en-GB"), time: "12:16", min: "16.4", deg: "4.0" }));
    setSlider(X.play.day, 103);
    expect(status()).toContain(fill(S.right, { date: dateText(103, "en-GB") }));
  });

  it("takes the eight from the tilt, a line from the ellipse and a loop from Mars", async () => {
    renderWithProviders(<AnalemmaPage />);
    await sky();
    press(X.play.tilt_only);
    expect(status()).toContain(S.even);
    press(X.play.ellipse_only);
    expect(status()).toContain(S.line);
    press(X.play.mars);
    expect(status()).toContain(S.loop);
    expect(sliderText(X.play.tilt)).toMatch(/^25\.2/);
    press(X.play.earth);
    expect(status()).toContain(EIGHT);
    setSlider(X.play.tilt, 0);
    setSlider(X.play.eccentricity, 0);
    expect(status()).toContain(S.point);
  });

  it("shows the whole year's 53 photos at once", async () => {
    renderWithProviders(<AnalemmaPage />);
    const drawing = await sky();
    press(X.play.whole_year);
    expect(sliderText(X.play.day)).toMatch(/^365/);
    expect(suns(drawing)).toBe(108);
  });

  it("sets the check cases up", async () => {
    renderWithProviders(<AnalemmaPage />);
    await sky();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    expect(status()).toContain(S.even);
    act(() => fireEvent.click(buttons[2]));
    expect(sliderText(X.play.day)).toMatch(/^307/);
    expect(status()).toContain(EIGHT);
    act(() => fireEvent.click(buttons[4]));
    expect(sliderText(X.play.perihelion)).toMatch(/^270/);
    act(() => fireEvent.click(buttons[5]));
    expect(status()).toContain(S.loop);
  });

  it("previews the eight from August on, no controls", async () => {
    renderWithProviders(<AnalemmaPreview paused />);
    expect(suns(await sky())).toBe(68);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

/**
 * The page "The rain that comes from ahead" against a mocked engine whose defaults are
 * the real engine's (`src/test/experiments.ts`): the drawings, every equation explained;
 * Bradley's star on a day of March; the star in the plane that runs at us; the pole's
 * circle; an earth at rest; the parallax beside it; the umbrella; the check cases'
 * "Set it up"; and the preview.
 *
 * The year is stopped by its own slider first: only a year at rest says the day.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { AberrationPage, AberrationPreview } from "./aberration-page";

const M = E.aberration;
const P = M.play;
const S = P.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The play's line under the controls. */
const status = () =>
  screen.getAllByRole("status").find((element) => element.className.includes("text-primary"))?.textContent;
const sky = () => screen.findByRole("img", { name: M.view_sky });
/** The day's slider, whose label carries the date. */
const setDay = (day: string) =>
  act(() => fireEvent.change(screen.getByRole("slider", { name: /^Day:/ }), { target: { value: day } }));
const choose = (star: string) =>
  act(() => fireEvent.change(screen.getByRole("combobox", { name: P.star }), { target: { value: star } }));
/** The part of a line before its first gap, as the page's language writes the rest. */
const opening = (line: string) => line.split("{{")[0];

beforeEach(() => mockExperiments());

describe("the rain that comes from ahead", () => {
  it("draws the sky, the four stars, the rain and the chart, every equation explained", async () => {
    renderWithProviders(<AberrationPage />);
    await sky();
    for (const name of [M.view_four, M.view_rain, M.view_year]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // Five in the background, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(13);
    expect(screen.getByText(M.sweet.trick)).toBeInTheDocument();
    expect(screen.getByText("35 Camelopardalis · 411 ly")).toBeInTheDocument();
    expect(screen.getByText("20.50")).toBeInTheDocument();
    expect(screen.getByText("10,064")).toBeInTheDocument();
  });

  it("shows Bradley's star furthest south on 18 March", async () => {
    renderWithProviders(<AberrationPage />);
    await sky();
    setDay("77");
    await waitFor(() => expect(status()).toMatch(/^On (18 March|March 18) the star stands 19\.8″/));
    expect(status()).toMatch(/41\.0″ wide and 39\.6″ high; it stands furthest south on (18 March|March 18)/);
  });

  it("draws a line for Regulus, which the earth runs straight at twice a year", async () => {
    renderWithProviders(<AberrationPage />);
    await sky();
    choose("regulus");
    // 90° between sun and star: day 79 + (149.83 − 90)/360 of a year.
    setDay("140");
    await waitFor(() => expect(status()).toContain("runs almost straight at the star"));
    expect(status()).toContain(fill(S.line, { width: "41.0" }));
  });

  it("draws a circle at the pole, and nothing for an earth at rest", async () => {
    renderWithProviders(<AberrationPage />);
    await sky();
    setDay("77");
    setSlider(P.latitude, "90");
    await waitFor(() => expect(status()).toContain(opening(S.circle)));
    expect(screen.getByRole("combobox", { name: P.star })).toHaveValue("own");
    setSlider(P.speed, "0");
    await waitFor(() => expect(status()).toBe(S.still));
  });

  it("shows the parallax beside it on demand, enlarged 970 times", async () => {
    renderWithProviders(<AberrationPage />);
    await sky();
    const words = fill(M.scene.parallax, { factor: "970" });
    expect(screen.queryByText(words)).not.toBeInTheDocument();
    act(() => fireEvent.click(screen.getByRole("radio", { name: P.scope_both })));
    expect(screen.getByText(words)).toBeInTheDocument();
  });

  it("tilts the umbrella further for a runner", async () => {
    renderWithProviders(<AberrationPage />);
    await sky();
    expect(screen.getByText(fill(M.rain.tilt, { deg: "13" }))).toBeInTheDocument();
    setSlider(P.walk, "5");
    await waitFor(() => expect(screen.getByText(fill(M.rain.tilt, { deg: "38" }))).toBeInTheDocument());
  });

  it("sets up the star opposite, and Bradley's earth", async () => {
    renderWithProviders(<AberrationPage />);
    await sky();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[2]));
    await waitFor(() => expect(status()).toContain("19.3″ high"));
    expect(screen.getByRole("combobox", { name: P.star })).toHaveValue("camel");
    act(() => fireEvent.click(buttons[3]));
    await waitFor(() => expect(status()).toContain("40.4″ wide"));
    expect(screen.getByText("10,210")).toBeInTheDocument();
  });

  it("previews the star's year, no controls", async () => {
    renderWithProviders(<AberrationPreview paused />);
    expect(await sky()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

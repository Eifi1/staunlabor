/**
 * The page of the day longer than the year against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the two views, every equation explained; Mercury's day of two years
 * and what the sun does at each place; Venus; one side to the sun; the check cases' "Set it up";
 * and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { MercuryPage, MercuryPreview } from "./mercury-page";
import { useTried } from "./tried";

const M = E.mercury;
const S = M.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const says = (text: string) =>
  waitFor(() => expect(screen.getAllByRole("status").map((element) => element.textContent)).toContain(text));
const sky = () => screen.findByRole("img", { name: M.view_sky });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));

const DAY = fill(S.day, { days: "175.9", years: "2.00" });
const LOOP = fill(S.loop, { deg: "1.11", days: "8.1" });

beforeEach(() => {
  useTried.getState().forget();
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

describe("the day longer than the year", () => {
  it("draws the sky and the count, every equation explained, and says Mercury's day is two years", async () => {
    renderWithProviders(<MercuryPage />);
    expect(await sky()).toBeInTheDocument();
    expect(screen.getByRole("img", { name: M.view_turns })).toBeInTheDocument();
    // Three in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(10);
    await says(`${DAY} ${LOOP} ${S.here_noon}`);
    expect(screen.getByText(M.scene.lens_noon)).toBeInTheDocument();
  });

  it("lets the sun rise twice in the east and set twice in the west", async () => {
    renderWithProviders(<MercuryPage />);
    await sky();
    act(() => fireEvent.click(screen.getByText(M.play.places.east)));
    await says(`${DAY} ${LOOP} ${S.here_east}`);
    expect(screen.getByText(M.scene.lens_east)).toBeInTheDocument();
    act(() => fireEvent.click(screen.getByText(M.play.places.west)));
    await says(`${DAY} ${LOOP} ${S.here_west}`);
  });

  it("goes east on Venus, and has no day where one side always faces the sun", async () => {
    renderWithProviders(<MercuryPage />);
    await sky();
    press(M.planets.venus);
    await says(`${fill(S.day, { days: "116.8", years: "0.52" })} ${S.east}`);
    press(M.planets.mercury);
    press(M.play.locked);
    await says(fill(S.swing, { deg: "47.4" }));
    setSlider(M.play.e, "0");
    await says(S.still);
  });

  it("turns the sun round only on an orbit drawn long enough, and far out if the planet turns slowly", async () => {
    renderWithProviders(<MercuryPage />);
    await sky();
    setSlider(M.play.e, "0.1");
    await says(`${DAY} ${S.west}`);
    press(M.planets.mercury);
    setSlider(M.play.turns, "0.8");
    await says(`${fill(S.day, { days: "439.8", years: "5.00" })} ${fill(S.far_loop, { deg: "11.9", days: "33.7" })}`);
  });

  it("moves the time by hand", async () => {
    renderWithProviders(<MercuryPage />);
    await sky();
    setSlider(M.play.laps, "2");
    await waitFor(() => expect(screen.getByText("176")).toBeInTheDocument());
  });

  it("sets up the check cases", async () => {
    renderWithProviders(<MercuryPage />);
    await sky();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    await waitFor(() => expect(sliderText(M.play.turns)).toMatch(/^[-−]0\.92/));
    act(() => fireEvent.click(buttons[4]));
    await says(fill(S.swing, { deg: "47.4" }));
  });

  it("previews the sky, no controls", async () => {
    renderWithProviders(<MercuryPreview paused />);
    expect(await sky()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

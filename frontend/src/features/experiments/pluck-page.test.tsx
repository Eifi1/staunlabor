/**
 * The plucked string's page against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the string, its harmonics and the
 * trick's modes; the fret's fifth and octave; the middle's missing even
 * harmonics; the string taken by the finger and let go; the answer held back
 * until it has been plucked in the middle and near the bridge; the check
 * cases' "Set it up"; the sound off until asked; and the preview.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { PluckPage, PluckPreview } from "./pluck-page";
import { useTried } from "./tried";
import fixtures from "./test-fixtures.json";
import { HARMONICS, PLAYED, heard, type PluckedString } from "./simulate/pluck";

const P = E.pluck;
const STRING = fixtures.defaults.pluck as PluckedString;

const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
/** The play card's line under the string: where it is held or was plucked. */
const status = () => screen.getAllByRole("status").find((element) => element.closest(".side-views"))?.textContent;
const plucked = (at: string, hz: string, list: string) => fill(P.play.status.missing, { at, hz, list });

/** The string's drawing, its box laid over its view box so a pointer's place
 *  is a place in the drawing (jsdom lays nothing out). */
async function drawing() {
  const view = await screen.findByRole("group", { name: P.view_string });
  const [, , w, h] = view.getAttribute("viewBox")!.split(" ").map(Number);
  const box = { left: 0, top: 0, width: w, height: h, right: w, bottom: h, x: 0, y: 0 };
  vi.spyOn(view, "getBoundingClientRect").mockReturnValue({ ...box, toJSON: () => ({}) });
  return view;
}

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

describe("the plucked string", () => {
  it("draws the string, its harmonics and the trick's modes, every equation explained", async () => {
    renderWithProviders(<PluckPage />);
    expect(await screen.findByRole("group", { name: P.view_string })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: fill(P.view_harmonics, { missing: "5, 10" }) })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: P.view_trick })).toBeInTheDocument();
    // Five in what happens, two in how it is computed, one for each of the six check cases.
    expect(legends()).toHaveLength(13);
    // Plucked a fifth from the bridge on the open string: 110 Hz, the fifth and tenth missing.
    expect(status()).toBe(plucked("1/5", "110.0", "5, 10"));
    expect(sliderText(P.play.at)).toMatch(/^20\.0\b/);
    expect(sliderText(P.play.fret)).toMatch(/^100\.0\b/);
    expect(screen.getByText(fill(P.play.caption, { slow: "250", taller: "15" }))).toBeInTheDocument();
    expect(screen.getByText(P.model.intro)).toBeInTheDocument();
    expect(screen.getByText(P.sweet.numbers)).toBeInTheDocument();
  });

  it("sounds a fifth higher at two thirds of the length and an octave higher at half", async () => {
    renderWithProviders(<PluckPage />);
    await screen.findByRole("group", { name: P.view_string });
    setSlider(P.play.fret, String((2 / 3) * 100));
    await waitFor(() => expect(status()).toBe(plucked("1/5", "165.0", "5, 10")));
    expect(screen.getByText("702.0")).toBeInTheDocument();
    setSlider(P.play.fret, "50");
    await waitFor(() => expect(status()).toBe(plucked("1/5", "220.0", "5, 10")));
    expect(screen.getByText("1,200.0")).toBeInTheDocument();
  });

  it("plucked in the middle, every even harmonic is missing; at a third, every third", async () => {
    renderWithProviders(<PluckPage />);
    await screen.findByRole("group", { name: P.view_string });
    setSlider(P.play.at, "50");
    await waitFor(() => expect(status()).toBe(plucked("1/2", "110.0", "2, 4, 6, 8, 10, 12")));
    expect(screen.getByRole("img", { name: fill(P.view_harmonics, { missing: "2, 4, 6, 8, 10, 12" }) }));
    setSlider(P.play.at, String(100 / 3));
    await waitFor(() => expect(status()).toBe(plucked("1/3", "110.0", "3, 6, 9, 12")));
    setSlider(P.play.at, "25.8");
    await waitFor(() => expect(status()).toBe(fill(P.play.status.none, { at: "25.8 %", hz: "110.0" })));
  });

  it("takes the string where the finger holds it and plucks it when let go", async () => {
    renderWithProviders(<PluckPage />);
    const view = await drawing();
    // The middle of the open string, 5 mm up: x = 316 − 0.5·296, y = 64 − 0.005·15·296.
    fireEvent.pointerDown(screen.getByTestId("pluck-grip"), { pointerId: 1, clientX: 168, clientY: 41.8 });
    await waitFor(() => expect(status()).toBe(fill(P.play.status.held, { at: "1/2", h: "5.0" })));
    fireEvent.pointerUp(view, { pointerId: 1 });
    await waitFor(() => expect(status()).toBe(plucked("1/2", "110.0", "2, 4, 6, 8, 10, 12")));
    expect(sliderText(P.play.at)).toMatch(/^50\.0\b/);
  });

  it("holds back the answer until the string has been plucked in the middle and near the bridge", async () => {
    renderWithProviders(<PluckPage />);
    await screen.findByRole("group", { name: P.view_string });
    const pluck = () => fireEvent.click(screen.getByRole("button", { name: P.play.pluck }));
    setSlider(P.play.at, "50");
    pluck();
    expect(screen.queryByText(P.play.verdict)).not.toBeInTheDocument();
    setSlider(P.play.at, "10");
    pluck();
    expect(await screen.findByText(P.play.verdict)).toBeInTheDocument();
    // At a tenth the second pulls with 95 %, the third with 87 % of the first.
    expect(screen.getByText("95")).toBeInTheDocument();
    expect(screen.getByText("87")).toBeInTheDocument();
  });

  it("sets up the middle's case and the mirror's, half a swing on and stopped", async () => {
    renderWithProviders(<PluckPage />);
    await screen.findByRole("group", { name: P.view_string });
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    fireEvent.click(buttons[3]);
    await waitFor(() => expect(sliderText(P.play.at)).toMatch(/^50\.0\b/));
    expect(status()).toBe(plucked("1/2", "110.0", "2, 4, 6, 8, 10, 12"));
    fireEvent.click(buttons[1]);
    await waitFor(() => expect(sliderText(P.play.fret)).toMatch(/^66\.7\b/));
    fireEvent.click(buttons[4]);
    await waitFor(() => expect(sliderText(P.play.at)).toMatch(/^20\.0\b/));
    expect(sliderText(P.play.fret)).toMatch(/^100\.0\b/);
  });

  it("plays sixteen harmonics as they pull on the bridge, the sound off until asked", async () => {
    renderWithProviders(<PluckPage />);
    await screen.findByRole("group", { name: P.view_string });
    expect(screen.queryByRole("slider", { name: P.play.volume })).not.toBeInTheDocument();
    // jsdom has no Web Audio: the switch says so in place of the hint, which names the sixteen.
    expect(P.play.sound_hint).toContain("{{count}}");
    expect([PLAYED, HARMONICS]).toEqual([16, 12]);
    // Plucked in the middle the pulls go 1 : 0 : 1/3 : 0 : 1/5.
    const middle = heard(STRING, { at: 0.5, height_m: 0.005, stop: 1 }, 5);
    middle.forEach((share, i) => expect(share).toBeCloseTo([1, 0, 1 / 3, 0, 1 / 5][i], 12));
  });

  it("previews the string swinging, no controls", async () => {
    renderWithProviders(<PluckPreview paused />);
    expect(await screen.findByRole("img", { name: P.view_string })).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
    expect(screen.queryByRole("img", { name: /harmonics/ })).not.toBeInTheDocument();
  });
});

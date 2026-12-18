/**
 * The talking tubes' page against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the tube, its spectrum, the vowel
 * chart and the trick's chart, every equation explained; Arai's a at the
 * start; the straight tube with its end corrected and ideal, and in warm air;
 * Story's MRI tract; a drag that makes the shape the reader's own; the check
 * cases' "Set it up"; and the preview, silent and without controls.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { useTried } from "./tried";
import { VowelsPage, VowelsPreview } from "./vowels-page";

const V = E.vowels;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
/** The play's line under the sliders: which tube, how long, its formants. */
const status = () =>
  screen.getAllByRole("status").find((element) => element.textContent?.includes("F1 ="))?.textContent;
const said = (name: string, length: string, f1: string, f2: string, f3: string) =>
  fill(V.play.status, { name, length, f1, f2, f3 });
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));

/** The tube's drawing, its box laid over its view box so a press's place is a
 *  place in the drawing (jsdom lays nothing out). */
async function tube() {
  const view = await screen.findByRole("group", { name: V.view_tube });
  const [, , w, h] = view.getAttribute("viewBox")!.split(" ").map(Number);
  const box = { left: 0, top: 0, width: w, height: h, right: w, bottom: h, x: 0, y: 0 };
  vi.spyOn(view, "getBoundingClientRect").mockReturnValue({ ...box, toJSON: () => ({}) });
  return view;
}

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

describe("the talking tubes", () => {
  it("draws the tube, its spectrum, the vowel chart and the trick, every equation explained", async () => {
    renderWithProviders(<VowelsPage />);
    await tube();
    expect(screen.getByRole("img", { name: V.view_spectrum })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: V.view_chart })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: V.view_nomogram })).toBeInTheDocument();
    // Five in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    // Arai's tube for a, 16 cm, at 20 °C: 671, 1235 and 2777 Hz.
    expect(status()).toBe(said(fill(V.play.names.plates, { vowel: "a" }), "16.0", "671", "1,235", "2,777"));
    expect(screen.getByText(V.model.tubes)).toBeInTheDocument();
    expect(screen.getByText(V.sweet.numbers)).toBeInTheDocument();
    expect(screen.getByRole("switch", { name: E.play.sound })).not.toBeChecked();
  });

  it("gives the straight tube 474, 1422 and 2370 Hz with its end corrected, 490, 1471 and 2452 Hz ideal", async () => {
    renderWithProviders(<VowelsPage />);
    await tube();
    pick(V.play.straight);
    await waitFor(() => expect(status()).toBe(said(V.play.names.straight, "17.5", "474", "1,422", "2,370")));
    pick(V.play.ends.ideal);
    await waitFor(() => expect(status()).toBe(said(V.play.names.straight, "17.5", "490", "1,471", "2,452")));
    // In air at body temperature every formant rises with the speed of sound: 504, 1513, 2522 Hz.
    setSlider(V.play.air, "37");
    await waitFor(() => expect(status()).toBe(said(V.play.names.straight, "17.5", "504", "1,513", "2,522")));
  });

  it("takes the vowels from Story's MRI tract, and from Arai's plates again", async () => {
    renderWithProviders(<VowelsPage />);
    await tube();
    pick(V.play.sets.mri);
    const mri = fill(V.play.names.mri, { vowel: "a" });
    await waitFor(() => expect(status()).toBe(said(mri, "17.1", "659", "945", "2,911")));
    pick("i");
    await waitFor(() =>
      expect(status()).toBe(said(fill(V.play.names.mri, { vowel: "i" }), "16.9", "257", "2,100", "2,944")),
    );
    pick(V.play.sets.plates);
    await waitFor(() =>
      expect(status()).toBe(said(fill(V.play.names.plates, { vowel: "i" }), "16.0", "279", "2,293", "3,018")),
    );
  });

  it("makes the shape the reader's own when a piece is dragged narrower", async () => {
    renderWithProviders(<VowelsPage />);
    const view = await tube();
    const pieces = view.querySelector("g.cursor-ns-resize");
    expect(pieces).not.toBeNull();
    // The eighth plate from the reed (x = 34 + 7.5 · 14), pressed 5 units off the axis: nearly shut.
    fireEvent.pointerDown(pieces!, { pointerId: 1, clientX: 139, clientY: 71 });
    fireEvent.pointerUp(view, { pointerId: 1 });
    await waitFor(() => expect(status()?.startsWith(`${V.play.names.own}, 16.0 cm`)).toBe(true));
    expect(screen.getByRole("radiogroup", { name: V.play.tube_own })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "a" })).not.toBeChecked();
  });

  it("sets up the end's case and Story's i", async () => {
    renderWithProviders(<VowelsPage />);
    await tube();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    await waitFor(() => expect(status()).toBe(said(V.play.names.straight, "17.5", "474", "1,422", "2,370")));
    act(() => fireEvent.click(buttons[2]));
    const story = fill(V.play.names.mri, { vowel: "i" });
    await waitFor(() => expect(status()).toBe(said(story, "16.9", "265", "2,160", "3,028")));
  });

  it("previews the tubes one after the other, no controls", async () => {
    renderWithProviders(<VowelsPreview paused />);
    expect(await screen.findByRole("img", { name: V.view_tube })).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

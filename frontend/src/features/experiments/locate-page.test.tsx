/**
 * The page "Where does the sound come from?" against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the drawings, every equation explained; the two places
 * the start fits and the one a turn of the head leaves; the tone's loudness and where its swings
 * mislead; the bird hidden until the head is turned; the sound off until asked; the check
 * cases' "Set it up"; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { LocatePage, LocatePreview } from "./locate-page";

const T = E.locate;
const S = T.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const right = (deg: string) => fill(T.play.place.right, { deg });
/** The line under the sliders: which ear was first, and the places that leaves. */
const says = (...lines: string[]) =>
  waitFor(() => expect(screen.getAllByRole("status").map((element) => element.textContent)).toContain(lines.join(" ")));
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const scene = () => screen.findByRole("img", { name: T.view_scene });
const START = [fill(S.right_first, { late: "342" }), fill(S.two, { one: right("40"), other: right("140") })];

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
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("where the sound comes from", () => {
  it("draws the head, the ears and both charts, every equation explained, and names two places", async () => {
    renderWithProviders(<LocatePage />);
    await scene();
    for (const name of [T.view_ears, T.view_pitch, T.view_place]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // Five in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(13);
    await says(...START);
    expect(screen.getByRole("switch")).not.toBeChecked();
  });

  it("leaves one place once the head is turned, and two again when it is turned back", async () => {
    renderWithProviders(<LocatePage />);
    await scene();
    press(T.play.turn_button);
    await says(fill(S.right_first, { late: "176" }), fill(S.told, { place: right("40"), mirror: right("140") }));
    expect(sliderText(T.play.turn)).toMatch(/^20\b/);
    press(T.play.turn_button);
    await says(...START);
  });

  it("fits one place only from exactly the side, and front or behind when both ears hear it at once", async () => {
    renderWithProviders(<LocatePage />);
    await scene();
    setSlider(T.play.source, 90);
    await says(fill(S.right_first, { late: "656" }), fill(S.one, { place: right("90") }));
    setSlider(T.play.source, 0);
    await says(S.even, fill(S.two, { one: T.play.place.ahead, other: T.play.place.behind }));
  });

  it("says how much louder a tone is, and where its swings no longer tell the side", async () => {
    renderWithProviders(<LocatePage />);
    await scene();
    expect(screen.getAllByText(T.play.tone_note)).toHaveLength(2);
    pick(T.play.kinds.tone);
    await says(fill(S.right_first, { late: "507" }), fill(S.right_louder, { db: "1.7" }), START[1]);
    expect(screen.queryByText(T.play.tone_note)).not.toBeInTheDocument();
    // The check case "half a swing out" sets the pitch: 45 degrees, 1000 Hz, just short of half a swing.
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    const places = fill(S.two, { one: right("45"), other: right("135") });
    await says(fill(S.right_first, { late: "485" }), fill(S.right_louder, { db: "5.3" }), places);
    expect((await scene()).textContent).toContain("?");
    setSlider(T.play.source, 60);
    // Such a tone fits more places than two: none is named and no ring drawn, turned head or not.
    const ends = (...lines: string[]) =>
      waitFor(() =>
        expect(screen.getAllByRole("status").some((line) => line.textContent?.endsWith(lines.join(" ")))).toBe(true),
      );
    await ends(S.misleads, S.unsure);
    expect((await scene()).textContent).not.toContain("?");
    setSlider(T.play.pitch, 4000);
    await ends(S.too_high, S.unsure);
    press(T.play.turn_button);
    await ends(S.too_high, S.unsure);
  });

  it("hides a new bird until a turn of the head tells its place", async () => {
    // Naught draws the bird nearest the middle line, ahead and on the right.
    vi.spyOn(Math, "random").mockReturnValue(0);
    renderWithProviders(<LocatePage />);
    await scene();
    press(T.play.hide);
    await says(fill(S.right_first, { late: "133" }), fill(S.two, { one: right("15"), other: right("165") }));
    expect(screen.queryByRole("slider", { name: T.play.source })).not.toBeInTheDocument();
    press(T.play.turn_button);
    await says(fill(S.left_first, { late: "44" }), fill(S.told, { place: right("15"), mirror: right("165") }));
    expect(sliderText(T.play.source)).toMatch(/^15\b/);
  });

  it("previews the wave without controls", async () => {
    renderWithProviders(<LocatePreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

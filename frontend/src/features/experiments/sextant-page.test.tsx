/**
 * The sextant's page against the engine's defaults (`src/test/experiments.ts`): the three drawings, every equation explained; the
 * Sun brought to the horizon and the place read; a minute too far and the mile it costs; the clock; the check cases' "Set it up";
 * and the preview.
 *
 * Read for a reader who asked for reduced motion, for whom the arm goes straight to its end, so no frame has to be waited for.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { SextantPage, SextantPreview } from "./sextant-page";
import { useTried } from "./tried";

const S = E.sextant;
const L = S.play.status;
/** A line with its values and plain spaces, as the page's text is compared here. */
const fill = (line: string, values: Record<string, string> = {}) =>
  Object.entries(values)
    .reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line)
    .replaceAll("\u00a0", " ");
const says = (...lines: string[]) =>
  waitFor(() =>
    expect(screen.getAllByRole("status").map((element) => element.textContent?.replaceAll("\u00a0", " "))).toContain(
      lines.join(" "),
    ),
  );
const place = (line: string, angle: string) => fill(line, { angle });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const sextant = () => screen.findByRole("img", { name: S.view_sextant });
const GOOD = fill(L.good, { miles: "1.5" });

beforeEach(() => {
  useTried.getState().forget();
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

describe("the Sun brought down to the sea", () => {
  it("draws the sextant, the chart and the earth, every equation explained, the Sun still high", async () => {
    renderWithProviders(<SextantPage />);
    expect(await sextant()).toBeInTheDocument();
    for (const name of [S.view_chart, S.view_earth]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Three in the model, three in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    await says(fill(L.far_above, { deg: "19.8" }));
    expect(screen.queryByTestId("image")).not.toBeInTheDocument();
    expect(screen.queryByTestId("found")).not.toBeInTheDocument();
  });

  it("brings the Sun to the horizon and reads the ship's place", async () => {
    renderWithProviders(<SextantPage />);
    await sextant();
    press(S.play.bring);
    const touching = fill(L.touch, {
      reading: "59° 47.6′",
      latitude: place(S.place.north, "40° 0.0′"),
      longitude: place(S.place.west, "30° 0.0′"),
    });
    await says(touching, GOOD);
    expect(screen.getByRole("button", { name: S.play.bring })).toBeDisabled();
    expect(screen.getByTestId("image")).toBeInTheDocument();
    expect(screen.getByTestId("found")).toBeInTheDocument();
  });

  it("puts the ship a mile off for a minute too far", async () => {
    renderWithProviders(<SextantPage />);
    await sextant();
    press(S.play.bring);
    press(S.play.minute);
    await says(fill(L.below, { min: "1.0", miles: "1.0", side: L.south }), GOOD);
  });

  it("puts the ship too far west with a clock that is fast", async () => {
    renderWithProviders(<SextantPage />);
    await sextant();
    setSlider(S.play.latitude, "0");
    setSlider(S.play.clock, "8");
    press(S.play.bring);
    await waitFor(() =>
      expect(screen.getAllByRole("status").some((e) => e.textContent?.replaceAll("\u00a0", " ").includes("2.0"))).toBe(
        true,
      ),
    );
    const line = fill(L.fast, { sec: "8", miles: "2.0" });
    expect(screen.getAllByRole("status").some((e) => e.textContent?.replaceAll("\u00a0", " ").includes(line))).toBe(
      true,
    );
  });

  it("sets up the check cases, Bowditch's noon among them", async () => {
    renderWithProviders(<SextantPage />);
    await sextant();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    const noon = fill(L.touch, {
      reading: "69° 18.1′",
      latitude: place(S.place.north, "39° 42.2′"),
      longitude: place(S.place.west, "157° 25.2′"),
    });
    await says(noon, GOOD);
    // The scale's very end, far past the Sun.
    act(() => fireEvent.click(buttons[0]));
    await says(fill(L.far_below, { deg: "60.2" }));
  });

  it("previews the sextant, no controls", async () => {
    renderWithProviders(<SextantPreview paused />);
    expect(await sextant()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

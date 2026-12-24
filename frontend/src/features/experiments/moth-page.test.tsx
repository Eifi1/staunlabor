/**
 * The page of the moth that turned black against a mocked engine whose answer is
 * the real engine's (`src/test/experiments.ts`): the drawings and every equation
 * explained; the line that says what the moths do, in every air; the buttons that
 * let years pass; the pale copies that are hidden until one asks; a place without
 * newcomers; the check cases' "Set it up"; and the preview.
 *
 * Read for a reader who asked for reduced motion; the years wait for Start for
 * everybody, so no frame has to be waited for.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { MothPage, MothPreview } from "./moth-page";
import { figures, type Place } from "./simulate/moth";

const X = E.moth;
const START: Place = { start: 0.01, sooty: 1.5, clean: 0.85, newcomers: 0.03, clears: 1974 };
const percent = (share: number) => (100 * share).toFixed(1);
/** The line the page has for this place in this year. */
const said = (key: keyof typeof X.play.status, year: number, place: Partial<Place> = {}) => {
  const f = figures({ ...START, ...place }, year);
  const words = { year, dark: percent(f.dark), pale: percent(1 - f.dark), genes: percent(f.pale_genes) };
  return Object.entries(words).reduce((line, [k, v]) => line.replace(`{{${k}}}`, String(v)), X.play.status[key]);
};
const told = (line: string) => waitFor(() => expect(screen.getByText(line)).toBeInTheDocument());
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const bark = () => screen.findByRole("img", { name: X.view_bark });
const inYear = (year: number) => setSlider(X.play.year, year);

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

describe("the moth that turned black", () => {
  it("opens in 1848 with one dark moth in a hundred, and explains every equation", async () => {
    renderWithProviders(<MothPage />);
    const drawing = await bark();
    for (const name of [X.view_course, X.view_race]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // Four in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    // A key no catalogue has would stand on the page as its own name.
    expect(document.body.textContent).not.toMatch(/experiments\.|\bmoth\.\w/);
    expect(drawing.textContent).toContain(X.scene.sooty.replace("{{year}}", "1848"));
    expect(drawing.textContent).toContain(X.scene.dark.replace("{{n}}", "1"));
    await told(said("rising", 1848));
  });

  it("tells the rise, the long stand, the wait after the soot, the fall and the rarity", async () => {
    renderWithProviders(<MothPage />);
    await bark();
    press(X.play.ten);
    press(X.play.one);
    await told(said("rising", 1859));
    inYear(1930);
    await told(said("level", 1930));
    inYear(1990);
    await told(said("falling", 1990));
    expect((await bark()).textContent).toContain(X.scene.clean.replace("{{year}}", "1990"));
    inYear(2048);
    await told(said("gone", 2048));
    expect(screen.getByRole("button", { name: X.play.ten })).toBeDisabled();
  });

  it("does not bring the pale ones back where nobody moves in", async () => {
    renderWithProviders(<MothPage />);
    await bark();
    setSlider(X.play.newcomers, 0);
    inYear(2020);
    await told(said("waiting", 2020, { newcomers: 0 }));
    // Its share of pale moths never falls below a half again: the tile has no years to say.
    expect(figures({ ...START, newcomers: 0 }, 2020).back_year).toBeNull();
  });

  it("lets the newcomers win where the camouflage hardly helps, and stand still where nothing acts", async () => {
    renderWithProviders(<MothPage />);
    await bark();
    setSlider(X.play.sooty, 100);
    await told(said("thinning", 1848, { sooty: 1 }));
    setSlider(X.play.newcomers, 0);
    await told(said("still", 1848, { sooty: 1, newcomers: 0 }));
  });

  it("marks the dark moths that hide a pale copy only when asked", async () => {
    renderWithProviders(<MothPage />);
    const drawing = await bark();
    inYear(1973);
    await told(said("level", 1973));
    expect(drawing.querySelectorAll("[data-hidden]")).toHaveLength(0);
    act(() => fireEvent.click(screen.getByRole("switch", { name: new RegExp(X.play.reveal) })));
    const hidden = Math.round(100 * figures(START, 1973).hidden * figures(START, 1973).dark);
    await waitFor(() => expect(drawing.querySelectorAll("[data-hidden]")).toHaveLength(hidden));
  });

  it("sets up Haldane's fifty generations and the count of 1991", async () => {
    renderWithProviders(<MothPage />);
    await bark();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    await told(said("level", 1898, { newcomers: 0 }));
    act(() => fireEvent.click(buttons[5]));
    await told(said("falling", 1991));
  });

  it("previews the trunk alone, no controls", async () => {
    renderWithProviders(<MothPreview paused />);
    expect(await screen.findByLabelText(X.view_bark)).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

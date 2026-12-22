/**
 * The phases of the moon's page against a mocked engine whose answer is the
 * real engine's (`src/test/experiments.ts`): the scene, the year's latitudes
 * and the trick's eight moons, every equation explained; the page's crescent,
 * 9.8 % lit, a partial eclipse of the sun in 26.5 days; "Finsternis" to it and
 * on to a total eclipse of the moon; a flat path with an eclipse at the next
 * full moon; the moon's age set to the first quarter; the check cases' "Set it
 * up"; and the preview.
 *
 * The twin starts paused here (the test asks for reduced motion), so the clock
 * stands at the start and the tests read what a press leaves.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { PhasesPage, PhasesPreview } from "./phases-page";

const P = E.phases;
const S = P.play.status;
const fill = (line: string, values: Record<string, string> = {}) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The line under the sliders: the phase and the eclipse now or the next. */
const status = () =>
  screen.getAllByRole("status").find((element) => / % /.test(element.textContent ?? ""))?.textContent;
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

describe("the phases of the moon", () => {
  it("draws the scene, the year and the trick's eight moons, every equation explained", async () => {
    renderWithProviders(<PhasesPage />);
    await scene();
    const year = screen.getByRole("img", { name: P.view_year });
    // The latitude drawn on 366 days of the year.
    expect(year.querySelector("polyline")?.getAttribute("points")?.split(" ")).toHaveLength(366);
    expect(screen.getByRole("img", { name: P.view_trick })).toBeInTheDocument();
    // Six in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(13);
    const next = fill(S.next, { days: "26.5", kind: S.kind.solar_partial });
    expect(status()).toBe(`${fill(S.waxing_crescent, { lit: "9.8" })} ${next}`);
    expect(screen.getByText(P.model.lit_numbers)).toBeInTheDocument();
    expect(screen.getByText(P.model.limits_numbers)).toBeInTheDocument();
    expect(screen.getByText(P.sweet.numbers)).toBeInTheDocument();
  });

  it("jumps to the partial eclipse of the sun at the new moon, then to a total one of the moon", async () => {
    renderWithProviders(<PhasesPage />);
    await scene();
    press(P.play.eclipse);
    const sun = `${fill(S.new, { lit: "0.0" })} ${fill(S.now, { kind: S.kind.solar_partial })}`;
    await waitFor(() => expect(status()).toBe(sun));
    press(P.play.eclipse);
    const moon = `${fill(S.full, { lit: "100.0" })} ${fill(S.now, { kind: S.kind.lunar_total })}`;
    await waitFor(() => expect(status()).toBe(moon));
  });

  it("in the earth's plane the next full moon is a total eclipse, and at the quarter half is lit", async () => {
    renderWithProviders(<PhasesPage />);
    await scene();
    setSlider(P.play.tilt, "0");
    await waitFor(() =>
      expect(status()).toBe(
        `${fill(S.waxing_crescent, { lit: "9.8" })} ${fill(S.next, { days: "11.8", kind: S.kind.lunar_total })}`,
      ),
    );
    setSlider(P.play.age, "7.3826");
    await waitFor(() => expect(status()?.startsWith(fill(S.first_quarter, { lit: "50.0" }))).toBe(true));
  });

  it("sets up the crescent and the year of seven eclipses", async () => {
    renderWithProviders(<PhasesPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    await waitFor(() =>
      expect(status()).toBe(
        `${fill(S.waxing_crescent, { lit: "9.8" })} ${fill(S.next, { days: "11.8", kind: S.kind.lunar_total })}`,
      ),
    );
    act(() => fireEvent.click(buttons[5]));
    await waitFor(() => expect(status()).toContain(fill(S.next, { days: "0.8", kind: S.kind.lunar_total })));
    expect(screen.getByText(fill(P.play.year_note, { solar: "4", lunar: "3" }))).toBeInTheDocument();
  });

  it("previews the moon going round, no controls", async () => {
    renderWithProviders(<PhasesPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

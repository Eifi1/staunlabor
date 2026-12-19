/**
 * The magnet that turns light's page against a mocked engine whose answer is the
 * real engine's (`src/test/experiments.ts`): the bench, the spectrum and the
 * trick's chart, every equation explained; dark at first, crossed filters and no
 * current; the current on turns green light by 8.7° and lets 2.1 % of white
 * light through, reversed the other way; "Turn to dark" turns the analyser 8.2°
 * further, a coloured trace of 0.05 % left, and in sodium yellow 7.6° to dark;
 * the garnet's 2 cm against the current; there and back twice the turn; the
 * check cases' "Set it up"; and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { formatNumber } from "@/shared/lib/format";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { FaradayPage, FaradayPreview } from "./faraday-page";
import { useTried } from "./tried";

const F = E.faraday;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const n = (v: number, digits: number) => formatNumber(v, digits, "en");
/** The play's line under the controls, among the page's status lines. */
const statuses = () => screen.getAllByRole("status").map((element) => element.textContent ?? "");
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const bench = () => screen.findByRole("img", { name: F.view_bench });
const on = (beta: number, nm: number, pct: number) =>
  fill(F.play.status.on, { beta: n(beta, 1), nm: n(nm, 0), pct: n(pct, 1) });

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

describe("the magnet that turns light", () => {
  it("draws the bench, the spectrum and the trick, every equation explained, dark at first", async () => {
    renderWithProviders(<FaradayPage />);
    await bench();
    expect(screen.getByRole("img", { name: F.view_spectrum })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: F.view_trick })).toBeInTheDocument();
    // Eight in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(15);
    expect(statuses()).toContain(F.play.status.dark);
    expect(sliderText(F.play.current)).toMatch(/^10\.0\b/);
    expect(screen.getByText(F.model.coil_numbers)).toBeInTheDocument();
    expect(screen.getByText(F.sweet.numbers)).toBeInTheDocument();
  });

  it("switched on, the coil turns green light by 8.7° and 2.1 % comes through; reversed, the other way", async () => {
    renderWithProviders(<FaradayPage />);
    await bench();
    press(F.play.switch_on);
    await waitFor(() => expect(statuses()).toContain(on(8.7475, 550, 2.0923)));
    press(F.play.reverse);
    await waitFor(() => expect(statuses()).toContain(on(-8.7475, 550, 2.0923)));
    press(F.play.switch_off);
    await waitFor(() => expect(statuses()).toContain(F.play.status.dark));
  });

  it("turns the analyser after the light: white light leaves a coloured trace, sodium yellow goes dark", async () => {
    renderWithProviders(<FaradayPage />);
    await bench();
    press(F.play.switch_on);
    press(F.play.follow);
    await waitFor(() =>
      expect(statuses()).toContain(fill(F.play.status.followed_white, { deg: n(8.2, 1), rest: n(0.05, 2) })),
    );
    expect(sliderText(F.play.analyser)).toMatch(/^98\.2\b/);
    pick(F.play.light_line);
    setSlider(F.play.colour, 589);
    press(F.play.follow);
    await waitFor(() => expect(statuses()).toContain(fill(F.play.status.followed_line, { deg: n(7.6, 1) })));
  });

  it("turns the light against the current in 2 cm of garnet, twice as far there and back in water", async () => {
    renderWithProviders(<FaradayPage />);
    await bench();
    pick(F.play.sample_garnet);
    setSlider(F.play.length, 2);
    press(F.play.switch_on);
    await waitFor(() => expect(statuses()).toContain(on(-26.3252, 550, 17.6763)));
    pick(F.play.sample_water);
    setSlider(F.play.length, 30);
    pick(F.play.passes_back);
    await waitFor(() => expect(statuses()).toContain(on(17.495, 550, 8.1766)));
  });

  it("sets up Malus's crossed filters in sodium yellow and the turn there and back", async () => {
    renderWithProviders(<FaradayPage />);
    await bench();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    await waitFor(() => expect(statuses()).toContain(on(7.5754, 589, 1.7379)));
    act(() => fireEvent.click(buttons[3]));
    await waitFor(() => expect(statuses()).toContain(on(15.1507, 589, 6.8309)));
  });

  it("previews the current switched on and off, no controls", async () => {
    renderWithProviders(<FaradayPreview paused />);
    expect(await bench()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

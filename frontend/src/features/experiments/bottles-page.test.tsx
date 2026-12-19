/**
 * The bottle organ's page against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the row of bottles, the tone chart and
 * the trick, every equation explained; the first bottle empty at 100.8 Hz, G2
 * and 49 cents; the eight tuned, the eighth at 75.9 % an octave up; the
 * formula's three quarters 32 cents short; the tea bottle chosen; a check case
 * set up; the sound off; and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { formatNumber } from "@/shared/lib/format";
import { E, legends, mockExperiments, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { BottlesPage, BottlesPreview } from "./bottles-page";
import { useTried } from "./tried";

const B = E.bottles;
/** The play's line under the water: the chosen bottle, its tone and note. */
const status = () =>
  screen.getAllByRole("status").find((element) => element.textContent?.includes(" Hz"))?.textContent ?? "";
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
/** A template with its placeholders filled. */
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const organ = () => screen.findByRole("group", { name: B.view_organ });
const blow = (n: number) => fill(B.play.blow, { n: String(n) });

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

describe("the bottle organ", () => {
  it("draws the bottles and both charts, every equation explained, the first bottle empty", async () => {
    renderWithProviders(<BottlesPage />);
    await organ();
    expect(screen.getByRole("img", { name: B.view_chart })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: B.view_trick })).toBeInTheDocument();
    // Six in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(13);
    const empty = { n: "1", share: "0.0", hz: "100.8", note: "G2", cents: "+49", over: "0" };
    expect(status()).toBe(fill(B.play.status, empty));
    expect(screen.getByText(B.model.neck_numbers)).toBeInTheDocument();
    expect(screen.getByText(B.sweet.numbers)).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: /^Blow bottle \d$/ })).toHaveLength(8);
    expect(screen.getByRole("switch", { name: E.play.sound })).not.toBeChecked();
  });

  it("tunes the eight, the eighth 75.9 % full an octave above the empty one", async () => {
    renderWithProviders(<BottlesPage />);
    await organ();
    press(B.play.tune);
    press(blow(8));
    const octave = { n: "8", share: "75.9", hz: "201.7", note: "G3", cents: "+49", over: formatNumber(1200, 0, "en") };
    await waitFor(() => expect(status()).toBe(fill(B.play.status, octave)));
    expect(sliderText(fill(B.play.water, { n: "8" }))).toMatch(/^75\.9\b/);
  });

  it("sets up the formula's three quarters, 32 cents short of the octave", async () => {
    renderWithProviders(<BottlesPage />);
    await organ();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    const quarter = { n: "8", share: "75.0", hz: "198.0", note: "G3", cents: "+18", over: formatNumber(1168, 0, "en") };
    await waitFor(() => expect(status()).toBe(fill(B.play.status, quarter)));
  });

  it("chooses the tea bottle, its neck and body as Monteiro et al. give them", async () => {
    renderWithProviders(<BottlesPage />);
    await organ();
    act(() => fireEvent.click(screen.getByRole("button", { name: B.play.bottles.tea })));
    await waitFor(() => expect(sliderText(B.play.neck_l)).toMatch(/^7\.0\b/));
    expect(sliderText(B.play.neck_d)).toMatch(/^2\.90\b/);
    const tea = { n: "1", share: "0.0", hz: "217.2", note: "A3", cents: "−22", over: "0" };
    await waitFor(() => expect(status()).toBe(fill(B.play.status, tea)));
  });

  it("previews the tuned row, no controls", async () => {
    renderWithProviders(<BottlesPreview paused />);
    expect(await screen.findByRole("img", { name: B.view_organ })).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

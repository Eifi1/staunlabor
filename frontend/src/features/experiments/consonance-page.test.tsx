/**
 * The page of the octave that melts together against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): both drawings, every equation explained, a semitone at the
 * start; the calm at the octave and at the unison; the button from dip to dip; the stretched tone and
 * the pure one without a dip; the slide that rests on a meeting; the check cases' "Set it up"; no
 * sound in the test's browser; and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { ConsonancePage, ConsonancePreview } from "./consonance-page";
import { useTried } from "./tried";

const M = E.consonance;
const S = M.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const status = () => screen.getAllByRole("status").map((element) => element.textContent);
const says = (line: string, values: Record<string, string> = {}) =>
  waitFor(() => expect(status()).toContain(fill(line, values)));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const drawing = () => screen.findByRole("group", { name: M.view_partials });

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

describe("why the octave melts together", () => {
  it("draws the combs, the curve and the trick, every equation explained, and starts rough", async () => {
    renderWithProviders(<ConsonancePage />);
    expect(await drawing()).toBeInTheDocument();
    expect(screen.getByRole("img", { name: M.view_trick })).toBeInTheDocument();
    // Four in the model, one in how it is computed, five check cases.
    expect(legends()).toHaveLength(10);
    await says(S.rough, { n: "1", m: "1", hz: "16" });
    expect(screen.getByText(fill(M.view.higher, { hz: "278" }))).toBeInTheDocument();
    for (const n of ["2.5", "48.0", "24.3"]) expect(screen.getByText(fill(M.trick.octave, { n }))).toBeInTheDocument();
  });

  it("is calm at the octave and at the unison, and rougher a semitone below the octave", async () => {
    renderWithProviders(<ConsonancePage />);
    await drawing();
    setSlider(M.play.cents, "1200");
    await says(S.meet, { n: "2", m: "1" });
    setSlider(M.play.cents, "1100");
    await says(S.between, { n: "2", m: "1", hz: "29" });
    setSlider(M.play.cents, "0");
    await says(S.unison);
  });

  it("goes from dip to dip by the button, and from the last to the first again", async () => {
    renderWithProviders(<ConsonancePage />);
    await drawing();
    for (const [n, m] of ["65", "54", "43", "32", "53", "21", "65"]) {
      press(M.play.next);
      await says(S.meet, { n, m });
    }
  });

  it("moves the dip with stretched partials, and has none for pure tones", async () => {
    renderWithProviders(<ConsonancePage />);
    await drawing();
    pick(M.play.tone_stretched);
    setSlider(M.play.cents, "1200");
    await says(S.between, { n: "2", m: "1", hz: "26" });
    press(M.play.next);
    await says(S.meet, { n: "2", m: "1" });
    expect(sliderText(M.play.cents)).toContain("1,284");
    pick(M.play.tone_pure);
    await says(S.apart);
    expect(screen.getByRole("button", { name: M.play.next })).toBeDisabled();
    // Three cents still count a twentieth of the roughest place; two do not.
    setSlider(M.play.cents, "3");
    await says(S.between, { n: "1", m: "1", hz: "0.5" });
    setSlider(M.play.cents, "2");
    await says(S.near);
  });

  it("lets the higher note slide by itself, and a setting by hand stops it", async () => {
    renderWithProviders(<ConsonancePage />);
    await drawing();
    setSlider(M.play.cents, "1195");
    press("Run");
    await waitFor(() => expect(status()).toContain(fill(S.meet, { n: "2", m: "1" })), { timeout: 60_000 });
    setSlider(M.play.cents, "600");
    expect(screen.getByRole("button", { name: "Run" })).toBeInTheDocument();
    expect(sliderText(M.play.cents)).toContain("600");
  }, 180_000);

  it("sets up the bar's octave, and has no sound where the browser has none", async () => {
    renderWithProviders(<ConsonancePage />);
    await drawing();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(5);
    act(() => fireEvent.click(buttons[3]));
    await says(S.meet, { n: "3", m: "2" });
    expect(screen.getByRole("radio", { name: M.play.tone_bar })).toBeChecked();
    act(() => fireEvent.click(buttons[4]));
    await says(S.rough, { n: "1", m: "1", hz: "26" });
    expect(sliderText(M.play.lower)).toContain("440");
    expect(screen.getByRole("switch", { name: E.play.sound })).toBeDisabled();
  });

  it("previews the drawing alone, on its way to the octave, no controls", async () => {
    renderWithProviders(<ConsonancePreview paused />);
    expect(await screen.findByRole("img", { name: M.view_partials })).toBeInTheDocument();
    expect(screen.getByText(fill(M.view.higher, { hz: "467" }))).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

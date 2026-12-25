/**
 * The page of the tone nobody plays against a mocked engine whose defaults are
 * the real engine's (`src/test/experiments.ts`): the partials, the match and the
 * trick, every equation explained; the lowest partials struck out and the pitch
 * that stays; the small loudspeaker; a shift that lets two pitches compete;
 * silence; the check cases' "Set it up"; no sound in the test's browser; and the
 * preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { MissingtonePage, MissingtonePreview } from "./missingtone-page";
import { useTried } from "./tried";

const M = E.missingtone;
const S = M.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const status = () => screen.getAllByRole("status").map((element) => element.textContent);
const says = (line: string, values: Record<string, string> = {}) =>
  waitFor(() => expect(status()).toContain(fill(line, values)));
const view = () => screen.findByRole("group", { name: M.view_tone });
const partial = (n: number) => screen.getByRole("button", { name: fill(M.play.partial, { n: String(n) }) });
const press = (element: HTMLElement) => act(() => fireEvent.click(element));
/** The page's figure under this label, its value with its unit. */
const tile = (label: string) => screen.getByText(label).closest(".\\@container")?.textContent;

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

describe("the tone nobody plays", () => {
  it("draws the partials, the match and the trick, every equation explained, and starts with the whole note", async () => {
    renderWithProviders(<MissingtonePage />);
    expect(await view()).toBeInTheDocument();
    expect(screen.getByRole("img", { name: M.view_match })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: M.view_trick })).toBeInTheDocument();
    // Five in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    await says(S.there, { hz: "100" });
  });

  it("keeps the pitch while the lowest partials go, one after the other", async () => {
    renderWithProviders(<MissingtonePage />);
    await view();
    for (let i = 0; i < 4; i++) press(screen.getByRole("button", { name: M.play.strike }));
    expect(partial(4)).toHaveAttribute("aria-pressed", "false");
    expect(partial(5)).toHaveAttribute("aria-pressed", "true");
    await says(S.missing, { hz: "100" });
    expect(tile(M.play.lowest)).toContain("500");
    press(partial(1));
    await says(S.there, { hz: "100" });
  });

  it("keeps the pitch in the small loudspeaker, and gives the whole note back", async () => {
    renderWithProviders(<MissingtonePage />);
    await view();
    press(screen.getByRole("radio", { name: M.play.speaker_small }));
    await says(S.missing, { hz: "100" });
    expect(tile(M.play.lowest)).toContain("300");
    press(screen.getByRole("button", { name: M.play.whole }));
    await says(S.there, { hz: "100" });
    expect(sliderText(M.play.speaker_from)).toContain("0");
  });

  it("sets up the voice on the telephone and the shifted partials, where two pitches compete", async () => {
    renderWithProviders(<MissingtonePage />);
    await view();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    press(buttons[0]);
    await says(S.missing, { hz: "150" });
    press(buttons[3]);
    await says(`${S.wavers} ${S.few}`, { hz: "218", other: "182" });
    expect(sliderText(M.play.shift)).toContain("45");
    expect(tile(M.play.pitch)).toContain("217.6");
  });

  it("tells one partial from none, and has no sound where the browser has none", async () => {
    renderWithProviders(<MissingtonePage />);
    await view();
    for (const n of [1, 2, 3, 4, 5, 6, 7, 8, 10, 11, 12]) press(partial(n));
    await says(S.single, { hz: "900" });
    setSlider(M.play.speaker_from, "1000");
    await says(S.silent);
    expect(screen.getByRole("button", { name: M.play.strike })).toBeDisabled();
    expect(screen.getByRole("switch", { name: E.play.sound })).toBeDisabled();
  });

  it("previews the partials alone, no controls", async () => {
    renderWithProviders(<MissingtonePreview paused />);
    expect(await screen.findByRole("img", { name: M.view_tone })).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

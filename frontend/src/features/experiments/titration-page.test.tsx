/**
 * The titration's page against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the glass and the trick's drawing, every equation
 * explained; nothing to see up to drop 499, one drop to the turning one, and that
 * one pink; methyl orange little by little in acetic acid, turned from the start
 * in thin acid; more acid, more drops; the check cases' "Set it up"; the preview.
 *
 * The tap itself is not waited for: the buttons and the slider let the drops fall.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { TitrationPage, TitrationPreview } from "./titration-page";

const T = E.titration;
const S = T.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The line under the sliders: the pH now and what the next drop does, or what the turning one did. */
const status = () => screen.getAllByRole("status").find((element) => /pH|drop|dye/.test(element.textContent ?? ""));
const says = (line: string, values: Record<string, string>) =>
  waitFor(() => expect(status()).toHaveTextContent(fill(line, values)));
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const scene = () => screen.findByRole("img", { name: T.view_scene });
/** The glass's colour as drawn. */
const liquid = () => screen.getByTestId("liquid").getAttribute("fill");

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

describe("the drop that turns it all", () => {
  it("draws the glass and the trick, every equation explained, no lye in the acid yet", async () => {
    renderWithProviders(<TitrationPage />);
    await scene();
    expect(screen.getByRole("img", { name: T.view_trick })).toBeInTheDocument();
    // Six in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(13);
    await says(S.start, { ph: "1.00", step: "0.0017" });
    for (const line of [T.model.jump, T.model.half_numbers, T.model.dye_numbers, T.model.count_numbers]) {
      expect(screen.getByText(line)).toBeInTheDocument();
    }
    expect(screen.getByText(T.sweet.numbers)).toBeInTheDocument();
  });

  it("goes from colourless to pink with drop 501, and only that one", async () => {
    renderWithProviders(<TitrationPage />);
    await scene();
    const clear = liquid();
    press(T.play.before);
    await says(S.waiting, { n: "499", ph: "4.00", step: "3.00" });
    expect(liquid()).toBe(clear);
    press(T.play.one);
    await says(S.waiting, { n: "500", ph: "7.00", step: "3.00" });
    press(T.play.one);
    await says(S.sharp, { n: "501", from: "7.00", to: "10.00", before: "< 1", after: "74" });
    expect(liquid()).not.toBe(clear);
    expect(screen.queryByText(T.play.counted_note)).not.toBeInTheDocument();
    press(T.play.one);
    await says(S.after, { n: "502", ph: "10.30", turned: "501", equal: "500" });
  });

  it("turns methyl orange little by little in acetic acid, and has it turned from the start in a thin one", async () => {
    renderWithProviders(<TitrationPage />);
    await scene();
    pick(T.play.acids.acetic);
    pick(T.play.indicators.methyl_orange);
    setSlider(T.play.drops, "23");
    await says(S.gradual_start, { n: "23" });
    pick(T.play.strengths[2]);
    await says(S.at_once, { share: "73" });
    press(T.play.one);
    await waitFor(() => expect(status()).toHaveTextContent(/had turned without any lye/));
  });

  it("needs more drops for more acid, starting with a fresh glass", async () => {
    renderWithProviders(<TitrationPage />);
    await scene();
    setSlider(T.play.drops, "600");
    setSlider(T.play.volume, "40");
    await says(S.start, { ph: "1.00", step: "0.0011" });
    setSlider(T.play.drops, "1600");
    await waitFor(() => expect(status()).toHaveTextContent(/turned at drop 801; .* good for 800/));
    expect(screen.getByRole("button", { name: T.play.one })).toBeDisabled();
  });

  it("sets up the acetic acid's and the thin case", async () => {
    renderWithProviders(<TitrationPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[2]));
    await says(S.waiting, { n: "500", ph: "8.73", step: "1.27" });
    act(() => fireEvent.click(buttons[4]));
    await waitFor(() => expect(status()).toHaveTextContent(/After drop 501: pH 8\.00/));
  });

  it("previews the pink glass, no controls", async () => {
    renderWithProviders(<TitrationPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(liquid()).toBeTruthy();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

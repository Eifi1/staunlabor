/**
 * The page of ten violins, twice as loud, against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the three drawings, every equation explained; two violins
 * 1.23 times as loud as one, ten twice, by Warren's rule four; walking off; the ends of the
 * buttons; the sound off until asked; the check cases' "Set it up"; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { DecibelPage, DecibelPreview } from "./decibel-page";

const T = E.decibel;
const S = T.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The line under the sliders: how loud it is, and what one more would do. */
const says = (line: string, values: Record<string, string> = {}) =>
  waitFor(() =>
    expect(screen.getAllByRole("status").map((element) => element.textContent)).toContain(fill(line, values)),
  );
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const scene = () => screen.findByRole("img", { name: T.view_scene });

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

describe("ten violins, twice as loud", () => {
  it("draws the violins, the curve and the trick, every equation explained, one violin at first", async () => {
    renderWithProviders(<DecibelPage />);
    await scene();
    expect(screen.getByRole("img", { name: T.view_gain })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: T.view_steps })).toBeInTheDocument();
    // Five in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    await says(`${S.compared} ${S.next_heard}`, { step: "3.01" });
    expect(screen.getByRole("switch")).not.toBeChecked();
  });

  it("makes two violins 1.23 times as loud, ten twice, and then one more is not noticed", async () => {
    renderWithProviders(<DecibelPage />);
    await scene();
    press(T.play.add_one);
    await says(`${S.many} ${S.next_heard}`, { n: "2", m: "10", times: "1.23", step: "1.76" });
    press(T.play.again);
    press(T.play.add_ten);
    await says(`${S.many} ${S.next_unheard}`, { n: "10", m: "10", times: "2.00", step: "0.41" });
    press(T.play.add_ten);
    await says(`${S.many} ${S.next_unheard}`, { n: "100", m: "10", times: "4.00", step: "0.04" });
    expect(screen.getByRole("button", { name: T.play.add_double })).toBeDisabled();
    // A button that could not do what it says is off: ten times twenty is past the hundred.
    setSlider(T.play.players, "20");
    await waitFor(() => expect(screen.getByRole("button", { name: T.play.add_double })).toBeEnabled());
    expect(screen.getByRole("button", { name: T.play.add_ten })).toBeDisabled();
    press(T.play.again);
    await says(`${S.compared} ${S.next_heard}`, { step: "3.01" });
  });

  it("asks Warren: four violins are twice as loud, and twice as far is half", async () => {
    renderWithProviders(<DecibelPage />);
    await scene();
    pick(T.play.rules.warren);
    press(T.play.add_double);
    press(T.play.add_double);
    await says(`${S.many} ${S.next_unheard}`, { n: "4", m: "10", times: "2.00", step: "0.97" });
    press(T.play.again);
    setSlider(T.play.distance, "20");
    await says(`${S.one} ${S.next_heard}`, { m: "20", times: "0.50", step: "3.01" });
  });

  it("sets a check case up: ten violins at ten metres, whatever stood there", async () => {
    renderWithProviders(<DecibelPage />);
    await scene();
    setSlider(T.play.distance, "50");
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    await waitFor(() => expect(sliderText(T.play.players)).toMatch(/^10\b/));
    await says(`${S.many} ${S.next_unheard}`, { n: "10", m: "10", times: "2.00", step: "0.41" });
  });

  it("previews the violins joining in, no controls", async () => {
    renderWithProviders(<DecibelPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

/**
 * The radio's page against a mocked engine whose defaults are the real engine's
 * (`src/test/experiments.ts`): the radio with its dial, the dial close up, the
 * swing at the diode and the trick, every equation explained; the three things
 * the status says; the neighbour shut out by a sharper circuit; the knob that
 * turns by itself, for a reader who asked for reduced motion a step to the next
 * station; the sound, silent until asked; the check cases' "Set it up"; and the
 * preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { RadioPage, RadioPreview } from "./radio-page";

const M = E.radio;
const P = M.play;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
/** The play's line over the controls: which stations the knob has found. */
const status = () =>
  screen.getAllByRole("status").find((element) => element.className.includes("text-primary"))?.textContent;
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
/** Types a value into a slider's number box, as a reader does on a logarithmic track. */
const typeQuality = (value: string) => {
  const box = screen.getByRole("textbox", { name: P.quality });
  act(() => fireEvent.change(box, { target: { value } }));
  act(() => fireEvent.blur(box));
};
const scene = () => screen.findByRole("img", { name: M.view_scene });
/** A reader who asked for reduced motion: jsdom has no matchMedia of its own. */
const reducedMotion = () =>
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

beforeEach(() => mockExperiments());
afterEach(() => vi.unstubAllGlobals());

describe("the radio's knob", () => {
  it("draws the radio, both charts and the trick, every equation explained, between the stations at first", async () => {
    renderWithProviders(<RadioPage />);
    await scene();
    for (const name of [M.view_near, M.view_envelope, M.view_trick]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // Five in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    expect(status()).toBe(fill(P.status.none, { dial: "870", first: "972", share: "4.5" }));
    expect(screen.getByText(M.model.swing_numbers)).toBeInTheDocument();
    expect(screen.getByText(M.sweet.sharp)).toBeInTheDocument();
  });

  it("hears two neighbours at once, and one of them with a sharper circuit", async () => {
    renderWithProviders(<RadioPage />);
    await scene();
    setSlider(P.dial, "972");
    await waitFor(() =>
      expect(status()).toBe(fill(P.status.two, { first: "972", share: "100", second: "981", other: "48" })),
    );
    typeQuality("300");
    await waitFor(() =>
      expect(status()).toBe(fill(P.status.one, { first: "972", share: "100", second: "981", other: "18" })),
    );
  });

  it("goes from station to station, and from the last to the first", async () => {
    renderWithProviders(<RadioPage />);
    await scene();
    for (const khz of ["972", "981", "1,?413", "549", "765"]) {
      press(P.next);
      await waitFor(() => expect(sliderText(P.dial)).toMatch(new RegExp(`^${khz}\\b`)));
    }
    expect(status()).toBe(fill(P.status.one, { first: "765", share: "100", second: "972", other: "2.1" }));
  });

  it("steps to the next station instead of turning for a reader who asked for reduced motion", async () => {
    reducedMotion();
    renderWithProviders(<RadioPage />);
    await scene();
    press("Run");
    await waitFor(() => expect(sliderText(P.dial)).toMatch(/^972\b/));
    expect(screen.getByRole("button", { name: "Run" })).toBeInTheDocument();
  });

  it("is silent until asked, and says so where the browser has no sound", async () => {
    renderWithProviders(<RadioPage />);
    await scene();
    const sound = screen.getByRole("switch", { name: E.play.sound });
    expect(sound).not.toBeChecked();
    expect(sound).toBeDisabled();
    expect(screen.getByText(E.play.no_sound)).toBeInTheDocument();
  });

  it("sets up the check cases: the lowest station, and the sharp circuit", async () => {
    renderWithProviders(<RadioPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    await waitFor(() => expect(sliderText(P.dial)).toMatch(/^531\b/));
    act(() => fireEvent.click(buttons[5]));
    await waitFor(() => expect(sliderText(P.quality)).toMatch(/^300\b/));
    expect(sliderText(P.dial)).toMatch(/^972\b/);
  });

  it("shows the radio alone in the overview's preview", async () => {
    renderWithProviders(<RadioPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

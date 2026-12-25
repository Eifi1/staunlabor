/**
 * The microphone's page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the drawings,
 * every equation explained; half an atom's width and 0.89 mV at the start; no voltage without a charge; a charge that leaks;
 * a tone lost in the hiss; the resonance of a tight skin and the mass above it; the check cases' "Set it up"; the preview.
 *
 * Read for a reader who asked for reduced motion, for whom the drawing stands still, so no frame has to be waited for.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { MicrophonePage, MicrophonePreview } from "./microphone-page";

const X = E.microphone;
const P = X.play;
/** Found as the library reads a text: its hard spaces as plain ones. */
const plain = (text: string) => text.replace(/\u00a0/g, " ");
const fill = (line: string, values: Record<string, string>) =>
  plain(Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line));
const moves = (travel: string, atoms: string, volts: string) => fill(P.status.moves, { travel, atoms, volts });
const scene = () => screen.findByRole("img", { name: X.view_scene });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));

beforeEach(() => {
  mockExperiments();
  // jsdom has no matchMedia; here it answers as a reader's browser who asked for reduced motion.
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

describe("sound that becomes voltage", () => {
  it("draws the microphone, its chart and its atoms, every equation explained, half an atom's width at the start", async () => {
    renderWithProviders(<MicrophonePage />);
    await scene();
    expect(screen.getByRole("img", { name: X.view_chart })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_atoms })).toBeInTheDocument();
    // Four in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    expect(screen.getByText(moves("0.126 nm", "0.51", "0.893 mV"))).toBeInTheDocument();
  });

  it("gives nothing without a voltage, though the skin moves", async () => {
    renderWithProviders(<MicrophonePage />);
    await scene();
    setSlider(P.volts, "0");
    expect(await screen.findByText(fill(P.status.mute, { travel: "0.126 nm", atoms: "0.51" }))).toBeInTheDocument();
  });

  it("loses a deep tone when the charge leaks away", async () => {
    renderWithProviders(<MicrophonePage />);
    await scene();
    press(P.to_leak);
    const leaks = fill(P.status.leaks, { cutoff: "940", kept: "11" });
    expect(await screen.findByText(`${moves("0.126 nm", "0.5", "94.4 µV")} ${leaks}`)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: P.to_leak })).toBeDisabled();
  });

  it("says when a tone is lower than the microphone's own hiss", async () => {
    renderWithProviders(<MicrophonePage />);
    await scene();
    setSlider(P.level, "0");
    const quiet = `${moves("0.126 pm", "0.00051", "893 nV")} ${fill(P.status.hiss, { hiss: "17" })}`;
    expect(await screen.findByText(quiet)).toBeInTheDocument();
  });

  it("lets a tight skin overshoot in its resonance", async () => {
    renderWithProviders(<MicrophonePage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() =>
      fireEvent.change(screen.getByRole("textbox", { name: `${P.tension} (N/m)` }), { target: { value: "3160" } }),
    );
    act(() => fireEvent.blur(screen.getByRole("textbox", { name: `${P.tension} (N/m)` })));
    await waitFor(() => expect(sliderText(P.tension)).toMatch(/^3,?160\b/));
    press(P.to_resonance);
    const overshoots = fill(P.status.overshoots, { resonance: "23.8", gain: "2.4" });
    expect(await screen.findByText((text) => text.endsWith(overshoots))).toBeInTheDocument();
  });

  it("sets up the loudest of its examples", async () => {
    renderWithProviders(<MicrophonePage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    act(() => fireEvent.click(buttons[3]));
    expect(await screen.findByText(moves("1.26 µm", "5,000", "8.88 V"))).toBeInTheDocument();
    await waitFor(() => expect(sliderText(P.level)).toMatch(/^140\b/));
  });

  it("previews the microphone at work, no controls", async () => {
    renderWithProviders(<MicrophonePreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

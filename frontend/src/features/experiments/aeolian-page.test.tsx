/**
 * The page of the singing wires against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the
 * drawings, every equation explained; 473 Hz at the start, about an octave more in twice the wind, and no other tone on a
 * wire of another length; a harp string that is silent in a light breeze; the wind set to the own note; a power line too low
 * to hear; the check cases' "Set it up"; and the preview.
 *
 * Read for a reader who asked for reduced motion: the vortices stand, every number is there at once.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { AeolianPage, AeolianPreview } from "./aeolian-page";

const X = E.aeolian;
const S = X.play.status;
const filled = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent)
    .join(" ");
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
/** Types `value` into a slider's number. */
const typeIn = (name: string, value: string) => {
  const box = screen.getByRole("textbox", { name });
  act(() => fireEvent.change(box, { target: { value } }));
  act(() => fireEvent.blur(box));
};
const scene = () => screen.findByRole("img", { name: X.view_scene });

beforeEach(() => {
  mockExperiments();
  // jsdom has no matchMedia; here it answers as the browser of a reader who asked for reduced motion.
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

describe("the wires that sing in the wind", () => {
  it("draws the wire, the chart and the trick, every equation explained, 473 Hz at the start", async () => {
    renderWithProviders(<AeolianPage />);
    await scene();
    for (const name of [X.view_chart, X.view_trick]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Two in the model, three in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    expect(status()).toContain(filled(S.sings, { hz: "473" }));
    expect(status()).toContain(filled(S.meets, { n: "47" }));
  });

  it("sings 960 Hz in twice the wind, and the same tone on a wire of one metre, now beside its own note", async () => {
    renderWithProviders(<AeolianPage />);
    await scene();
    typeIn(`${X.play.wind} (m/s)`, "10");
    expect(status()).toContain(filled(S.sings, { hz: "960" }));
    typeIn(`${X.play.wind} (m/s)`, "5");
    typeIn(`${X.play.length} (m)`, "1");
    expect(status()).toContain(filled(S.sings, { hz: "473" }));
    expect(status()).toContain(filled(S.misses, { n: "5", own: "500" }));
    act(() => fireEvent.click(screen.getByRole("button", { name: X.play.to_note })));
    expect(status()).toContain(filled(S.sings, { hz: "500" }));
    expect(status()).toContain(filled(S.meets, { n: "5" }));
  });

  it("says why it is silent: no wind, or too little for a harp string", async () => {
    renderWithProviders(<AeolianPage />);
    await scene();
    pick(X.play.wire_harp);
    typeIn(`${X.play.wind} (m/s)`, "1");
    expect(status()).toContain(filled(S.weak, { v: "1.43" }));
    expect(screen.getByRole("button", { name: X.play.to_note })).toBeDisabled();
    typeIn(`${X.play.wind} (m/s)`, "0");
    expect(status()).toContain(S.calm);
  });

  it("shakes a power line too slowly to hear in a light wind", async () => {
    renderWithProviders(<AeolianPage />);
    await scene();
    pick(X.play.wire_line);
    typeIn(`${X.play.wind} (m/s)`, "1");
    expect(status()).toContain(filled(S.low, { hz: "6.7" }));
  });

  it("sets up the power line and the fence wire's 48th own note", async () => {
    renderWithProviders(<AeolianPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    expect(status()).toContain(filled(S.sings, { hz: "47.0" }));
    act(() => fireEvent.click(buttons[5]));
    expect(status()).toContain(filled(S.meets, { n: "48" }));
  });

  it("previews the wind, no controls", async () => {
    renderWithProviders(<AeolianPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

/**
 * The page of saving up for a flash against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; a full flash and one let off too early; an empty
 * capacitor; another device; the check cases' "Set it up"; and the preview.
 *
 * Read for a reader who asked for reduced motion: nothing fills before the first flash.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { FlashchargePage, FlashchargePreview } from "./flashcharge-page";

const X = E.flashcharge;
const S = X.play.status;
const filled = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent)
    .join(" ");
const button = (name: string) => screen.getByRole("button", { name });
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

describe("saving up for a flash", () => {
  it("draws the camera, the charts and the trick, every equation explained, the capacitor full", async () => {
    renderWithProviders(<FlashchargePage />);
    await scene();
    for (const name of [X.view_chart, X.view_trick]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Three in the model, three in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    expect(status()).toContain(filled(S.full, { e: "8.2" }));
    expect(button(X.play.fill)).toBeDisabled();
  });

  it("gives a full flash 51.2 kW, and no second one while the first is drawn", async () => {
    renderWithProviders(<FlashchargePage />);
    await scene();
    act(() => fireEvent.click(button(X.play.flash)));
    expect(status()).toContain(filled(S.last, { e: "8.2", ms: "0.16", kw: "51.2" }));
    expect(status()).not.toContain(filled(S.early, { pct: "100" }));
    expect(button(X.play.flash)).toBeDisabled();
  });

  it("says that a flash after half the time had half the energy", async () => {
    renderWithProviders(<FlashchargePage />);
    await scene();
    typeIn(`${X.play.waited} (s)`, "3.4");
    expect(status()).toContain(filled(S.part, { e: "8.2", s: "6.8" }));
    act(() => fireEvent.click(button(X.play.flash)));
    expect(status()).toContain(filled(S.last, { e: "4.1", ms: "0.16", kw: "25.5" }));
    expect(status()).toContain(filled(S.early, { pct: "50" }));
  });

  it("lets nothing off from an empty capacitor, and fills it at a press", async () => {
    renderWithProviders(<FlashchargePage />);
    await scene();
    typeIn(`${X.play.waited} (s)`, "0");
    expect(status()).toContain(filled(S.empty, { s: "6.8" }));
    expect(button(X.play.flash)).toBeDisabled();
    act(() => fireEvent.click(button(X.play.fill)));
    expect(status()).toContain(filled(S.full, { e: "8.2" }));
    expect(button(X.play.flash)).toBeEnabled();
  });

  it("keeps a full capacitor full when its voltage changes, with four times the energy at twice of it", async () => {
    renderWithProviders(<FlashchargePage />);
    await scene();
    typeIn(`${X.play.volts} (V)`, "160");
    expect(status()).toContain(filled(S.full, { e: "2.0" }));
    typeIn(`${X.play.volts} (V)`, "320");
    expect(status()).toContain(filled(S.full, { e: "8.2" }));
  });

  it("sets up the large flashgun and the flash one stop short", async () => {
    renderWithProviders(<FlashchargePage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    expect(status()).toContain(filled(S.full, { e: "60.3" }));
    act(() => fireEvent.click(buttons[4]));
    expect(status()).toContain(filled(S.part, { e: "8.2", s: "6.8" }));
  });

  it("previews the capacitor filling, no controls", async () => {
    renderWithProviders(<FlashchargePreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

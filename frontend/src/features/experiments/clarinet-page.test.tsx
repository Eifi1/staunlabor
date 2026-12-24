/**
 * The page of the clarinet that sounds so low against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; the clarinet cut to half and shorter; a breath
 * too soft and too hard; the check cases' "Set it up"; and the preview.
 *
 * Read for a reader who asked for reduced motion, so the puffs stand still.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { ClarinetPage, ClarinetPreview } from "./clarinet-page";

const X = E.clarinet;
const S = X.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent)
    .join(" ");
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
/** Types `value` into a slider's number. */
const typeIn = (name: string, unit: string, value: string) => {
  const box = screen.getByRole("textbox", { name: `${name} (${unit})` });
  act(() => fireEvent.change(box, { target: { value } }));
  act(() => fireEvent.blur(box));
};
const scene = () => screen.findByRole("img", { name: X.view_tubes });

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

describe("why the clarinet sounds so low", () => {
  it("draws the tubes, the reed's wave and all the tones, every equation explained", async () => {
    renderWithProviders(<ClarinetPage />);
    await scene();
    for (const name of [X.view_reed, X.view_tones]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Four in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    expect(status()).toContain(fill(S.lower, { hz: "146", steps: "12.0", flute: "292" }));
  });

  it("sounds as high as the flute at half the length, and higher when shorter still", async () => {
    renderWithProviders(<ClarinetPage />);
    await scene();
    expect(screen.getByRole("button", { name: X.play.to_same })).toBeDisabled();
    press(X.play.to_half);
    expect(sliderText(X.play.length)).toMatch(/^30\b/);
    expect(status()).toContain(fill(S.same, { flute: "292" }));
    typeIn(X.play.length, "cm", "20");
    expect(status()).toContain(fill(S.higher, { hz: "438", steps: "7.0", flute: "292" }));
    press(X.play.to_same);
    expect(status()).toContain(fill(S.lower, { hz: "146", steps: "12.0", flute: "292" }));
  });

  it("only hisses when blown too softly and is silent when blown too hard", async () => {
    renderWithProviders(<ClarinetPage />);
    await scene();
    typeIn(X.play.blow, "%", "30");
    expect(status()).toContain(fill(S.hiss, { least: "36" }));
    expect(screen.getByText(X.chart.none)).toBeInTheDocument();
    typeIn(X.play.blow, "%", "110");
    expect(status()).toContain(S.shut);
    typeIn(X.play.blow, "%", "60");
    expect(screen.queryByText(X.chart.none)).not.toBeInTheDocument();
  });

  it("sets up the clarinet that a machine blew", async () => {
    renderWithProviders(<ClarinetPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    expect(sliderText(X.play.length)).toMatch(/^52\b/);
    // 350/(4 · 0.52) = 168 Hz, 9.5 semitones under the flute.
    expect(status()).toContain(fill(S.lower, { hz: "168", steps: "9.5", flute: "292" }));
  });

  it("previews the running puffs, no controls", async () => {
    renderWithProviders(<ClarinetPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

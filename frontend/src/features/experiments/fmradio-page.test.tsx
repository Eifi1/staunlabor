/**
 * The page "Noise one does not hear" against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the
 * drawings, every equation explained; each disturbance weak and strong; nothing disturbing; the other station as strong and
 * stronger; the check cases' "Set it up"; no sound without Web Audio; and the preview.
 *
 * Read for a reader who asked for reduced motion, so the waves stand still.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { FmradioPage, FmradioPreview } from "./fmradio-page";

const X = E.fmradio;
const S = X.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent)
    .join(" ");
// The figures follow the slider a moment later (`useDeferredValue`), both receivers read anew.
const says = (line: string) => waitFor(() => expect(status()).toContain(line), { timeout: 60_000 });
const choose = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const scene = () => screen.findByRole("img", { name: X.view_waves });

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

describe("noise one does not hear", () => {
  it("draws both waves, their hands and the trick, every equation explained, the crackle weaker in the beat", async () => {
    renderWithProviders(<FmradioPage />);
    await scene();
    for (const name of [X.view_hands, X.view_turn]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // One in the trick, three in the model, six check cases.
    expect(legends()).toHaveLength(10);
    await says(fill(S.clear, { h: "27.0", b: "46.4" }));
  }, 180_000);

  it("loses the beat's lead in a strong hiss", async () => {
    renderWithProviders(<FmradioPage />);
    await scene();
    choose(X.play.kind_hiss);
    setSlider(X.play.strength, 10);
    await says(fill(S.clear, { h: "15.0", b: "34.3" }));
    setSlider(X.play.strength, 30);
    await says(fill(S.broken, { h: "5.5", b: "8.3" }));
  }, 180_000);

  it("says so when nothing disturbs", async () => {
    renderWithProviders(<FmradioPage />);
    await scene();
    setSlider(X.play.strength, 0);
    await says(S.none);
    expect(screen.getAllByText(X.play.still_note).length).toBeGreaterThan(0);
  }, 180_000);

  it("holds a weaker second station down, and lets a stronger one win", async () => {
    renderWithProviders(<FmradioPage />);
    await scene();
    choose(X.play.kind_station);
    setSlider(X.play.strength, 50);
    await says(fill(S.station, { h: "0.6", b: "25.8", a: "30" }));
    setSlider(X.play.strength, 100);
    await waitFor(() => expect(status()).toContain("neither wins"), { timeout: 60_000 });
    expect(screen.getByText(X.play.turn_all_note)).toBeInTheDocument();
    // Just above, the model has no clear winner yet.
    setSlider(X.play.strength, 119);
    await says("6.9 dB in the height");
    expect(status()).toContain("neither wins");
    setSlider(X.play.strength, 120);
    await says(S.other);
  }, 180_000);

  it("sets up the check with the least deviation", async () => {
    renderWithProviders(<FmradioPage />);
    await scene();
    act(() => fireEvent.click(screen.getAllByRole("button", { name: new RegExp(E.checks.set_up) })[1]));
    expect(sliderText(X.play.spread)).toContain("15");
    expect(sliderText(X.play.strength)).toContain("10");
    await says(fill(S.clear, { h: "15.0", b: "20.9" }));
  }, 180_000);

  it("lets one choose what to hear, and offers no sound where the browser has none", async () => {
    renderWithProviders(<FmradioPage />);
    await scene();
    choose(X.play.way_beat);
    expect(screen.getByRole("radio", { name: X.play.way_beat })).toBeChecked();
    expect(screen.getByText(E.play.no_sound)).toBeInTheDocument();
  }, 180_000);

  it("shows only the waves in the preview", async () => {
    renderWithProviders(<FmradioPreview paused />);
    await scene();
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.queryByRole("slider")).toBeNull();
  }, 180_000);
});

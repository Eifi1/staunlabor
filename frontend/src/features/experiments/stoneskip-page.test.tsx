/**
 * The page of the stone that skips over water against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; the buttons' throws and what is said of them;
 * the check cases' "Set it up"; and the preview.
 *
 * Read for a reader who asked for reduced motion, so a throw is over at once.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { StoneskipPage, StoneskipPreview } from "./stoneskip-page";

const X = E.stoneskip;
const S = X.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent)
    .join(" ");
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
/** Types `value` into a slider's number, whose name carries its unit. */
const typeIn = (name: string, value: string) => {
  const box = screen.getByRole("textbox", { name });
  act(() => fireEvent.change(box, { target: { value } }));
  act(() => fireEvent.blur(box));
};
const scene = () => screen.findByRole("img", { name: X.view_throw });
const TEN = fill(S.sinks_many, { n: "10", way: "9.3", last: "7.5" });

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

describe("the stone that skips over water", () => {
  it("draws the throw and both charts, every equation explained", async () => {
    renderWithProviders(<StoneskipPage />);
    await scene();
    for (const label of [X.view_chart, X.view_valley]) expect(screen.getByLabelText(label)).toBeInTheDocument();
    // Six in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(13);
    expect(status()).toContain(TEN);
  });

  it("says why a steep, a slow and a lazy throw fail", async () => {
    renderWithProviders(<StoneskipPage />);
    await scene();
    press(X.play.steep);
    expect(status()).toContain(`${S.sinks_none} ${fill(S.too_slow, { least: "12.8" })}`);
    press(X.play.slow);
    expect(status()).toContain(`${S.sinks_none} ${fill(S.too_slow, { least: "3.3" })}`);
    press(X.play.lazy);
    expect(status()).toContain(fill(S.topples_many, { n: "2", way: "4.2" }));
    typeIn(`${X.play.spin} (${X.play.per_second})`, "0");
    expect(status()).toContain(S.topples_none);
    press(X.play.flat);
    expect(status()).toContain(TEN);
  });

  it("sets up the easiest skip", async () => {
    renderWithProviders(<StoneskipPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    expect(sliderText(X.play.tilt)).toMatch(/^26\b/);
    expect(sliderText(X.play.speed)).toMatch(/^3\.5\b/);
    expect(status()).toContain(fill(S.sinks_one, { way: "0.3", last: "2.3" }));
  });

  it("previews the throw, no controls", async () => {
    renderWithProviders(<StoneskipPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

/**
 * The page of the squeaking chalk against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the
 * drawings, every equation explained; 1888 Hz at the start; silence when it is dragged, moved faster or broken in half; dots
 * at 55° and a chalk that sticks fast beyond, for want of force and for good; the check cases' "Set it up"; and the preview.
 *
 * Read for a reader who asked for reduced motion: the chalk stands, most of its line is there at once.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { ChalksqueakPage, ChalksqueakPreview } from "./chalksqueak-page";

const X = E.chalksqueak;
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

describe("the chalk that squeaks", () => {
  it("draws the chalk, the chart and the trick, every equation explained, 1888 Hz at the start", async () => {
    renderWithProviders(<ChalksqueakPage />);
    await scene();
    for (const name of [X.view_chart, X.view_trick]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Two in the model, three in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    expect(status()).toContain(filled(S.squeak, { hz: "1,888", v: "0.26" }));
  });

  it("falls silent when it is dragged, broken in half or moved faster", async () => {
    renderWithProviders(<ChalksqueakPage />);
    await scene();
    pick(X.play.hold_dragged);
    expect(status()).toContain(filled(S.quiet, { v: "0.11" }));
    pick(X.play.hold_broken);
    expect(status()).toContain(filled(S.quiet, { v: "0.13" }));
    pick(X.play.hold_pushed);
    typeIn(`${X.play.speed} (m/s)`, "0.3");
    expect(status()).toContain(filled(S.quiet, { v: "0.26" }));
  });

  it("writes dots at 55°, not when dragged, and sticks fast beyond", async () => {
    renderWithProviders(<ChalksqueakPage />);
    await scene();
    pick(X.play.hold_steep);
    expect(status()).toContain(filled(S.dots, { mm: "9.9", n: "15" }));
    expect(screen.getByText(X.chart.dots)).toBeInTheDocument();
    pick(X.play.way_dragged);
    expect(status()).toContain(filled(S.quiet, { v: "0.10" }));
    pick(X.play.way_pushed);
    typeIn(`${X.play.angle} (°)`, "58");
    // The number is the engine's; the words before it are enough here.
    expect(status()).toContain(S.weak.split("{{force}}")[0]);
    typeIn(`${X.play.angle} (°)`, "60");
    expect(status()).toContain(S.wedged);
  });

  it("names the dots, not the squeak's limit, where the chalk is about to hop", async () => {
    renderWithProviders(<ChalksqueakPage />);
    await scene();
    typeIn(`${X.play.angle} (°)`, "53");
    typeIn(`${X.play.press} (N)`, "6");
    expect(status()).toContain(S.near_squeak.split("{{hz}} Hz")[1]);
    typeIn(`${X.play.press} (N)`, "3");
    typeIn(`${X.play.speed} (m/s)`, "0.4");
    expect(status()).toContain(S.near_quiet);
  });

  it("sets up the slow stroke and the wedged chalk", async () => {
    renderWithProviders(<ChalksqueakPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    expect(status()).toContain(filled(S.squeak, { hz: "1,546", v: "0.26" }));
    act(() => fireEvent.click(buttons[5]));
    expect(status()).toContain(S.wedged);
  });

  it("previews the dots, no controls", async () => {
    renderWithProviders(<ChalksqueakPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

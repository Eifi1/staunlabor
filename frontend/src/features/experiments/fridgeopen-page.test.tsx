/**
 * The page of the fridge left open against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`):
 * the drawings, every equation explained; the start's open fridge; the door closed and the back outdoors; a better
 * machine that changes nothing indoors; the check cases' "Set it up"; and the preview.
 *
 * Read for a reader who asked for reduced motion: the clock stands, every number is there at once.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { FridgeopenPage, FridgeopenPreview } from "./fridgeopen-page";

const X = E.fridgeopen;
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

describe("the fridge left open", () => {
  it("draws the kitchen and the trick, every equation explained, 100 W staying in the kitchen", async () => {
    renderWithProviders(<FridgeopenPage />);
    const view = await scene();
    expect(screen.getByRole("img", { name: X.view_trick })).toBeInTheDocument();
    for (const [key, watts] of [
      ["drawn", "200"],
      ["electric", "100"],
      ["released", "300"],
    ] as const) {
      expect(view).toHaveTextContent(`${X.play.band[key]} ${watts} W`);
    }
    // Two in the model, three in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    expect(status()).toContain(filled(S.open, { watts: "100", day: "22.9" }));
  });

  it("heats closed too, less, and cools only with its back outdoors", async () => {
    renderWithProviders(<FridgeopenPage />);
    await scene();
    pick(X.play.setup_closed);
    expect(status()).toContain(filled(S.closed, { watts: "20", day: "20.6" }));
    pick(X.play.setup_outside);
    expect(status()).toContain(filled(S.outside, { watts: "200", day: "14.2" }));
  });

  it("lets a better machine change nothing indoors and everything with its back outdoors", async () => {
    renderWithProviders(<FridgeopenPage />);
    await scene();
    typeIn(X.play.cop, "3.5");
    expect(status()).toContain(filled(S.open, { watts: "100", day: "22.9" }));
    pick(X.play.setup_outside);
    expect(status()).toContain(filled(S.outside, { watts: "350", day: "9.8" }));
  });

  it("lets a better machine heat less behind a closed door, and says when one is too weak", async () => {
    renderWithProviders(<FridgeopenPage />);
    await scene();
    pick(X.play.setup_closed);
    typeIn(X.play.cop, "4");
    expect(status()).toContain(filled(S.closed, { watts: "10", day: "20.3" }));
    typeIn(X.play.cop, "0.5");
    typeIn(`${X.play.power} (W)`, "50");
    expect(status()).toContain(filled(S.weak, { watts: "50", day: "21.5" }));
  });

  it("sets up the sealed kitchen and the one that gets as cold as the fridge", async () => {
    renderWithProviders(<FridgeopenPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[2]));
    expect(status()).toContain(filled(S.open, { watts: "100", day: "24.4" }));
    expect(screen.getByText(X.play.settles_never)).toBeInTheDocument();
    act(() => fireEvent.click(buttons[5]));
    expect(status()).toContain(filled(S.rests, { hours: "5.5", day: "5.0" }));
  });

  it("previews the day, no controls", async () => {
    renderWithProviders(<FridgeopenPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

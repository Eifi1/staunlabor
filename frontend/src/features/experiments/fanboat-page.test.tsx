/**
 * The page of the sail in one's own wind against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; the flat sail that holds the cart; the other three
 * sails and where they send it; a push the friction holds; the check cases' "Set it up"; and the preview.
 *
 * Read for a reader who asked for reduced motion: the cart stands in the middle, every number is there at once.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { FanboatPage, FanboatPreview } from "./fanboat-page";

const X = E.fanboat;
const S = X.play.status;
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent)
    .join(" ");
const left = (line: string, pct: string) => line.replace("{{pct}}", pct);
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

describe("the sail in one's own wind", () => {
  it("draws the cart, the chart and the trick, every equation explained, and the flat sail holds the cart", async () => {
    renderWithProviders(<FanboatPage />);
    await scene();
    for (const name of [X.view_chart, X.view_trick]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Three in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    expect(status()).toContain(S.balance);
    expect(screen.getByRole("radio", { name: X.play.sail_flat })).toBeChecked();
  });

  it("rolls forward with the cupped sail, backward with a small one and with none", async () => {
    renderWithProviders(<FanboatPage />);
    await scene();
    pick(X.play.sail_cup);
    expect(status()).toContain(left(S.forward, "39"));
    pick(X.play.sail_small);
    expect(status()).toContain(left(S.back, "50"));
    pick(X.play.sail_down);
    expect(status()).toContain(S.alone);
  });

  it("stands still where the friction holds what is left", async () => {
    renderWithProviders(<FanboatPage />);
    await scene();
    pick(X.play.sail_cup);
    typeIn(`${X.play.jet} (m/s)`, "1");
    expect(status()).toContain(left(S.held, "39"));
    typeIn(`${X.play.friction} (N)`, "0");
    expect(status()).toContain(left(S.forward, "39"));
  });

  it("sets up the turn without loss and the fan alone", async () => {
    renderWithProviders(<FanboatPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    expect(status()).toContain(left(S.forward, "50"));
    act(() => fireEvent.click(buttons[3]));
    expect(status()).toContain(S.alone);
  });

  it("previews the cart, no controls", async () => {
    renderWithProviders(<FanboatPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

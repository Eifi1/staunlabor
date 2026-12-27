/**
 * The page on the balloon in the car against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; the four drives; the sliders; the run on faked
 * frames; the check cases' "Set it up"; and the preview.
 *
 * Read for a reader who asked for reduced motion, but for the one test that lets the car go.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { CarballoonPage, CarballoonPreview } from "./carballoon-page";

const X = E.carballoon;
const S = X.play.status;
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
const car = () => screen.findByRole("img", { name: X.view_car });
/** jsdom has no matchMedia; here it answers as the browser of a reader who did or did not ask for reduced motion. */
const motion = (reduced: boolean) =>
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: reduced && query === "(prefers-reduced-motion: reduce)",
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  }));

beforeEach(() => {
  mockExperiments();
  motion(true);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("the balloon that leans forwards", () => {
  it("draws the car, the swing and the slope, every equation explained", async () => {
    renderWithProviders(<CarballoonPage />);
    expect(await car()).toHaveTextContent(X.scene.settled);
    for (const name of [X.view_chart, X.view_slope]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Three in the background, two in how it is computed, five check cases.
    expect(legends()).toHaveLength(10);
    expect(status()).toContain(S.faster.replace("{{lean}}", "17.0"));
  });

  it("leans the other way as the car brakes and stands upright at a steady speed", async () => {
    renderWithProviders(<CarballoonPage />);
    await car();
    pick(X.play.drives.brake);
    expect(status()).toContain(S.slower.replace("{{lean}}", "31.5"));
    pick(X.play.drives.steady);
    expect(status()).toContain(S.steady);
    pick(X.play.drives.gentle);
    expect(status()).toContain(S.faster.replace("{{lean}}", "7.0"));
  });

  it("keeps the slanted line for another balloon and another string", async () => {
    renderWithProviders(<CarballoonPage />);
    await car();
    typeIn(`${X.play.diameter} (m)`, "0.4");
    typeIn(`${X.play.string} (m)`, "0.4");
    typeIn(`${X.play.push} (s)`, "8");
    expect(status()).toContain(S.faster.replace("{{lean}}", "17.0"));
    typeIn(`${X.play.accel} (m/s²)`, "4");
    expect(status()).toContain(S.faster.replace("{{lean}}", "22.2"));
  });

  it("sets up a check case, drives it to its end and shows the steady speed after the push", async () => {
    motion(false);
    // The frames are taken by hand: each call lets 50 ms pass.
    let now = 0;
    let waiting: FrameRequestCallback[] = [];
    vi.stubGlobal("requestAnimationFrame", (call: FrameRequestCallback) => waiting.push(call));
    vi.stubGlobal("cancelAnimationFrame", () => {});
    const pass = (seconds: number) => {
      for (let k = 0; k < seconds * 20; k += 1) {
        const calls = waiting;
        waiting = [];
        now += 50;
        act(() => calls.forEach((call) => call(now)));
      }
    };
    renderWithProviders(<CarballoonPage />);
    const view = await car();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(5);
    act(() => fireEvent.click(buttons[1]));
    expect(sliderText(X.play.accel)).toMatch(/^[−-]6\.0\b/);
    pass(2);
    expect(view).toHaveTextContent("−6.0 m/s²");
    expect(status()).toContain(S.slower.replace("{{lean}}", "31.5"));
    pass(10);
    // Six seconds after the push the drive has ended.
    expect(view).toHaveTextContent("11.0 s");
    expect(view).toHaveTextContent("0.0 m/s²");
    expect(status()).toContain(S.over);
  });

  it("previews the car, no controls", async () => {
    renderWithProviders(<CarballoonPreview paused />);
    expect(await car()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

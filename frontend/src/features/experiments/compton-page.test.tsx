/**
 * The page of the light that bounces like a ball against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; the same 2.43 pm for a gamma ray, X-rays and green
 * light; the light that is not turned; the electron that is held; the light on its way on faked frames; the check cases'
 * "Set it up"; and the preview.
 *
 * Read for a reader who asked for reduced motion, for whom the light is at its end at once, but for the one test that
 * lets it run.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { ComptonPage, ComptonPreview } from "./compton-page";

const X = E.compton;
const S = X.play.status;
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent)
    .join(" ");
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
/** Types `value` into a slider's number. */
const typeIn = (name: string, value: string) => {
  const box = screen.getByRole("textbox", { name });
  act(() => fireEvent.change(box, { target: { value } }));
  act(() => fireEvent.blur(box));
};
const said = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const scene = () => screen.findByRole("img", { name: X.view_scene });
/** Where the scene's electron is: the circle after its empty place, before the words' three. */
const electronX = async () => {
  const circles = (await scene()).querySelectorAll("circle");
  return Number(circles[1].getAttribute("cx"));
};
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

describe("the light that bounces like a ball", () => {
  it("draws the bounce, the momenta, the chart and the trick, every equation explained", async () => {
    renderWithProviders(<ComptonPage />);
    await scene();
    for (const name of [X.view_triangle, X.view_chart, X.view_trick]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // Four in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    expect(status()).toContain(said(S.kicked, { shift: "2.43", share: "3.43", energy: "580 eV" }));
  });

  it("makes every light longer by the same step", async () => {
    renderWithProviders(<ComptonPage />);
    await scene();
    pick(X.play.gamma);
    expect(status()).toContain(said(S.kicked, { shift: "2.43", share: "110", energy: "296 keV" }));
    typeIn(`${X.play.angle} (°)`, "180");
    expect(status()).toContain(said(S.kicked, { shift: "4.85", share: "221", energy: "388 keV" }));
  });

  it("says that green light frees no electron, and that light not turned stays as it is", async () => {
    renderWithProviders(<ComptonPage />);
    await scene();
    pick(X.play.green);
    expect(status()).toContain(said(S.held, { share: "0.000441", energy: "9.94 µeV", needed: "11.3 eV" }));
    expect(screen.getByText(X.play.too_weak)).toBeInTheDocument();
    // The lengthening, its share and the wavelength after are a free electron's.
    expect(screen.getAllByText(X.play.free_only)).toHaveLength(3);
    typeIn(`${X.play.angle} (°)`, "0");
    expect(status()).toContain(S.straight);
    expect(screen.getByText(X.play.untouched)).toBeInTheDocument();
  });

  it("runs to the electron and on, and shows both ends again at a change", async () => {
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
    renderWithProviders(<ComptonPage />);
    await scene();
    pick(X.play.gamma);
    const kicked = await electronX();
    press(X.play.send);
    pass(0.5);
    const still = await electronX();
    expect(still).toBeLessThan(kicked);
    pass(3);
    expect(await electronX()).toBeCloseTo(kicked, 6);
    typeIn(`${X.play.angle} (°)`, "90");
    expect(await electronX()).toBeCloseTo(kicked, 6);
  });

  it("sets up the gamma ray Compton measured and the edge", async () => {
    renderWithProviders(<ComptonPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    expect(sliderText(X.play.angle)).toMatch(/^135\b/);
    act(() => fireEvent.click(buttons[4]));
    expect(status()).toContain(said(S.kicked, { shift: "4.85", share: "259", energy: "477 keV" }));
  });

  it("previews the bounce, no controls", async () => {
    renderWithProviders(<ComptonPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

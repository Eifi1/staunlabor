/**
 * The page of the warm water that sloshes back against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; the year typed in and what the status says of
 * it; the sea without weather, and the one without echo and weather, which never tips; another weather; the years
 * running on faked frames; the check cases' "Set it up"; and the preview.
 *
 * Read for a reader who asked for reduced motion, for whom the years stand still, but for the one test that lets them
 * run.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { ElninoPage, ElninoPreview } from "./elnino-page";

const X = E.elnino;
const S = X.play.status;
const YEAR = `${X.play.year} (${X.play.year_unit})`;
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
const ocean = () => screen.findByRole("img", { name: X.view_ocean });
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

describe("the warm water that sloshes back", () => {
  it("draws the ocean, the years, the gaps and the three states, every equation explained", async () => {
    renderWithProviders(<ElninoPage />);
    await ocean();
    const drawn = [X.view_record, X.view_gaps, X.sweet.view_usual, X.sweet.view_nino, X.sweet.view_nina];
    for (const name of drawn) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Two in the model, six check cases.
    expect(legends()).toHaveLength(8);
    expect(status()).toContain(S.nina);
  });

  it("says which of the three states a year is in", async () => {
    renderWithProviders(<ElninoPage />);
    await ocean();
    typeIn(YEAR, "7.2");
    expect(status()).toContain(S.nino);
    expect((await ocean()).textContent).toContain("+2.3 °C");
    typeIn(YEAR, "6");
    expect(status()).toContain(S.nina);
    expect((await ocean()).textContent).toContain("−2.1 °C");
  });

  it("never tips without echo and weather, and a wave without an echo brings nothing home", async () => {
    renderWithProviders(<ElninoPage />);
    await ocean();
    pick(X.play.kind_calm);
    expect(sliderText(X.play.weather)).toMatch(/^0/);
    expect(screen.queryByText(X.view.no_gaps)).not.toBeInTheDocument();
    typeIn(`${X.play.echo} (%)`, "0");
    expect(screen.getByText(X.view.no_gaps)).toBeInTheDocument();
    expect(screen.getAllByText(X.play.no_gaps)).toHaveLength(4);
    expect(status()).toContain(S.nino);
  });

  it("draws another weather, and has none to draw where there is none", async () => {
    renderWithProviders(<ElninoPage />);
    await ocean();
    const line = () =>
      screen.getByRole("img", { name: X.view_record }).querySelector("polyline")!.getAttribute("points");
    const first = line();
    act(() => fireEvent.click(screen.getByRole("button", { name: X.play.other })));
    expect(line()).not.toBe(first);
    pick(X.play.kind_calm);
    expect(screen.getByRole("button", { name: X.play.other })).toBeDisabled();
  });

  it("lets the years run, two seconds a year", async () => {
    motion(false);
    // The frames are taken by hand: each call lets 50 ms pass.
    let now = 0;
    let waiting: FrameRequestCallback[] = [];
    vi.stubGlobal("requestAnimationFrame", (call: FrameRequestCallback) => waiting.push(call));
    vi.stubGlobal("cancelAnimationFrame", () => {});
    renderWithProviders(<ElninoPage />);
    await ocean();
    expect(status()).toContain(S.nina);
    for (let k = 0; k < 3.6 * 20; k += 1) {
      const calls = waiting;
      waiting = [];
      now += 50;
      act(() => calls.forEach((call) => call(now)));
    }
    expect(status()).toContain(S.nino);
  });

  it("sets up the weak echo and the wide ocean of its check cases", async () => {
    renderWithProviders(<ElninoPage />);
    await ocean();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    expect(sliderText(X.play.echo)).toMatch(/^30\b/);
    expect(screen.getByText(X.view.no_gaps)).toBeInTheDocument();
    act(() => fireEvent.click(buttons[4]));
    expect(sliderText(X.play.shore)).toMatch(/^16/);
  });

  it("previews the ocean, no controls", async () => {
    renderWithProviders(<ElninoPreview paused />);
    expect(await ocean()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

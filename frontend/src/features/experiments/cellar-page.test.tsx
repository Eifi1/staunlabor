/**
 * The year's warmth in the ground, the page against a mocked engine whose answer is
 * the real engine's (`src/test/experiments.ts`): the ground, the year and the trick
 * drawn, every equation explained; at cellar depth warmest on 7 September; half a year
 * late it is warmest when it is coldest outside; at the very top as the air, and in dry
 * sand far down still; frost only under the air of Davos; a check case's "Set it up";
 * the status line true at the sliders' ends; and the preview.
 */
import { beforeEach, afterEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { CellarPage, CellarPreview } from "./cellar-page";

const C = E.cellar;
const S = C.play.status;
/** The line under the depth's slider. */
const status = () => screen.getAllByRole("status").find((element) => /At |upside down/.test(element.textContent ?? ""));
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const scene = () => screen.findByRole("img", { name: C.view_ground });
const said = (line: string, figures: Record<string, string>) =>
  line.replace(/\{\{(\w+)\}\}/g, (_, key: string) => figures[key]);
/** A figure shown somewhere on the page: in a tile or a drawing. */
const shows = (text: string) => screen.queryAllByText(text).length > 0;

beforeEach(() => {
  mockExperiments();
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

describe("why a cellar is cool in summer", () => {
  it("draws the ground, the year and the trick, every equation explained", async () => {
    renderWithProviders(<CellarPage />);
    await scene();
    expect(screen.getByRole("img", { name: C.view_year })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: C.view_trick })).toBeInTheDocument();
    // Three in the model, one in how it is computed, one in the trick, six check cases.
    expect(legends()).toHaveLength(11);
    expect(status()?.textContent).toMatch(/^At 2\.5 m it is warmest around .*September.*, 52 days later than outside/);
    expect(shows("13.4") && shows("5.6") && shows("41") && shows("8.8")).toBe(true);
    expect(screen.queryByText(C.play.frost_tile)).not.toBeInTheDocument();
    expect(screen.getByText(C.sweet.half)).toBeInTheDocument();
  });

  it("half a year late it is warmest when it is coldest outside", async () => {
    renderWithProviders(<CellarPage />);
    await scene();
    press(C.play.half_year);
    await waitFor(() => expect(status()?.textContent).toMatch(/^The world upside down at 8\.8 m: .*January/));
    expect(status()?.textContent).toContain("±0.41 K");
    press(C.play.cellar);
    await waitFor(() => expect(status()?.textContent).toMatch(/^At 2\.5 m/));
  });

  it("is as warm as the air at the top, and stands still far down in dry sand", async () => {
    renderWithProviders(<CellarPage />);
    await scene();
    setSlider(C.play.depth, "0");
    await waitFor(() => expect(status()?.textContent).toBe(S.surface));
    pick(C.play.grounds.dry_sand);
    setSlider(C.play.depth, "15");
    await waitFor(() => expect(status()?.textContent).toBe(said(S.still, { depth: "15.0", mean: "9.5" })));
  });

  it("freezes only where the year swings past zero: Davos, not Bern", async () => {
    renderWithProviders(<CellarPage />);
    await scene();
    pick(C.play.places.davos);
    await waitFor(() => expect(screen.getByText(C.play.frost_tile)).toBeInTheDocument());
    expect(shows("2.3")).toBe(true);
    setSlider(C.play.mean, "9.5");
    await waitFor(() => expect(screen.queryByText(C.play.frost_tile)).not.toBeInTheDocument());
  });

  it("shows January and July outside, above the same ground", async () => {
    renderWithProviders(<CellarPage />);
    await scene();
    press(C.play.july);
    await waitFor(() => expect(screen.getAllByText(/18\.9/).length).toBeGreaterThan(0));
    press(C.play.january);
    await waitFor(() => expect(screen.getAllByText(/0\.1/).length).toBeGreaterThan(0));
  });

  it("sets up a case: Japan's soil at five metres", async () => {
    renderWithProviders(<CellarPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[2]));
    await waitFor(() => expect(status()?.textContent).toMatch(/5\.0 m/));
    expect(screen.getByRole("radio", { name: C.play.grounds.japan })).toBeChecked();
  });

  it("previews the ground, no controls", async () => {
    renderWithProviders(<CellarPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

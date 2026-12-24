/**
 * The page of the power kept in a wheel against a mocked engine whose defaults are the real engine's
 * (`src/test/experiments.ts`): the views, every equation explained; the steel ring that is full
 * early and the carbon one that takes the whole stop; the ring made to fit; the warning without a
 * reserve; the check cases' "Set it up"; the run, which moves the train; and the preview.
 *
 * But for the run the page is read for a reader who asked for reduced motion, for whom the train
 * stands at the platform and the ring is at its fullest.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { FlywheelPage, FlywheelPreview } from "./flywheel-page";
import { useTried } from "./tried";

const W = E.flywheel;
const STATUS = W.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const click = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const scene = () => screen.findByRole("img", { name: W.view_scene });
const choose = (material: string) =>
  act(() => fireEvent.change(screen.getByRole("combobox", { name: W.play.material }), { target: { value: material } }));
/** One of the page's status lines says it (the notice that nobody has checked it is one too). */
const says = (line: string) =>
  waitFor(() => expect(screen.getAllByRole("status").map((status) => status.textContent)).toContain(line));
const width = (part: string) => Number(screen.getByTestId(`part-${part}`).getAttribute("width"));

const STEEL_FULL = fill(STATUS.full, { taken: "15", back: "14" });
const CARBON_FITS = fill(STATUS.fits, { rpm: "10,821", strain: "26", back: "35" });

function reduceMotion(reduced: boolean) {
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
}

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
  reduceMotion(true);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("the power kept in a wheel", () => {
  it("draws the train, the ring's limit and the four materials, every equation explained", async () => {
    renderWithProviders(<FlywheelPage />);
    await scene();
    for (const name of [W.view_limit, W.view_materials]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // Five in the background, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(13);
    await says(STEEL_FULL);
  });

  it("fills a steel ring early, while the same mass of carbon takes the whole stop", async () => {
    renderWithProviders(<FlywheelPage />);
    await scene();
    // At the platform: nothing in the train's motion, most of it in the brakes' heat.
    expect(width("moving")).toBe(0);
    expect(width("brakes")).toBeGreaterThan(5 * width("wheel"));
    choose("carbon");
    await says(CARBON_FITS);
    expect(width("brakes")).toBeCloseTo(0, 6);
    expect(width("wheel")).toBeGreaterThan(5 * width("lost"));
    expect(screen.getByRole("button", { name: W.play.fit })).toBeDisabled();
  });

  it("makes the steel ring as heavy as the stop asks, unless that is more than the slider has", async () => {
    renderWithProviders(<FlywheelPage />);
    await scene();
    click(W.play.fit);
    await waitFor(() => expect(sliderText(W.play.ring)).toMatch(/^651/));
    await says(fill(STATUS.fits, { rpm: "4,241", strain: "50", back: "35" }));
    setSlider(W.play.train, "400");
    await waitFor(() => expect(screen.getByRole("button", { name: W.play.fit })).toBeDisabled());
  });

  it("warns of a ring without a reserve", async () => {
    renderWithProviders(<FlywheelPage />);
    await scene();
    setSlider(W.play.tension, "100");
    await says(`${fill(STATUS.full, { taken: "31", back: "19" })} ${STATUS.edge}`);
  });

  it("sets up its check cases", async () => {
    renderWithProviders(<FlywheelPage />);
    await scene();
    const buttons = () => screen.getAllByRole("button", { name: E.checks.set_up });
    expect(buttons()).toHaveLength(6);
    act(() => fireEvent.click(buttons()[3]));
    await waitFor(() => expect(sliderText(W.play.radius)).toMatch(/^80/));
    act(() => fireEvent.click(buttons()[5]));
    await says(CARBON_FITS);
    act(() => fireEvent.click(buttons()[0]));
    await says(STEEL_FULL);
  });

  it("moves the train as it runs", async () => {
    reduceMotion(false);
    renderWithProviders(<FlywheelPage />);
    const before = (await scene()).innerHTML;
    await waitFor(async () => expect((await scene()).innerHTML).not.toBe(before), { timeout: 60_000 });
  }, 180_000);

  it("previews the stop without a button", async () => {
    renderWithProviders(<FlywheelPreview paused />);
    await scene();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});

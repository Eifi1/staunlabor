/**
 * The crystal that sees double against a mocked engine whose answer is the
 * real engine's (`src/test/experiments.ts`): the page from above, the section,
 * Huygens' construction and the chart, every equation explained; the page's
 * 30 mm rhomb showing every letter twice, 3.28 mm apart, 6.56 mm at 60 mm; the
 * filter a quarter turn at a time leaving the one image or the other; a second
 * crystal's two, four and one image; a plate cut along its axis showing one;
 * the check cases' "Set it up"; and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { SparPage, SparPreview } from "./spar-page";
import { useTried } from "./tried";

const S = E.spar;
const fill = (line: string, values: Record<string, string> = {}) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
/** The play's line under the controls: the one status that reads as one of the page's. */
const shapes = Object.values<string>(S.play.status).map(
  (line) => new RegExp(`^${line.replace(/[.*+?^$()|[\]\\]/g, "\\$&").replace(/\{\{\w+\}\}/g, ".*")}$`),
);
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent ?? "")
    .find((text) => shapes.some((shape) => shape.test(text)));
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const page = () => screen.findByRole("img", { name: S.view_page });

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

describe("the crystal that sees double", () => {
  it("draws the page, the section, Huygens' wavelets and the chart, every equation explained, two images 3.28 mm apart", async () => {
    renderWithProviders(<SparPage />);
    await page();
    expect(screen.getByRole("img", { name: S.view_section })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: S.view_huygens })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: S.view_chart })).toBeInTheDocument();
    // Six in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(13);
    expect(status()).toBe(fill(S.play.status.two, { s: "3.28" }));
    expect(sliderText(S.play.turn)).toMatch(/^0\b/);
    expect(screen.getByText(S.model.ray_numbers)).toBeInTheDocument();
    expect(screen.getByText(S.sweet.numbers)).toBeInTheDocument();
  });

  it("shows the images twice as far apart through a crystal twice as thick", async () => {
    renderWithProviders(<SparPage />);
    await page();
    setSlider(S.play.thickness, "60");
    await waitFor(() => expect(status()).toBe(fill(S.play.status.two, { s: "6.56" })));
  });

  it("turns the filter a quarter at a time: only the circling image, then only the steady one", async () => {
    renderWithProviders(<SparPage />);
    await page();
    press(S.play.quarter);
    await waitFor(() => expect(status()).toBe(fill(S.play.status.filter_moving, { e: "50.0" })));
    press(S.play.quarter);
    await waitFor(() => expect(status()).toBe(fill(S.play.status.filter_steady, { o: "50.0" })));
    setSlider(S.play.filter, "45");
    await waitFor(() => expect(status()).toBe(fill(S.play.status.filter, { o: "25.0", e: "25.0" })));
  });

  it("splits each image again in a second crystal: two, four of a quarter, and one turned half round", async () => {
    renderWithProviders(<SparPage />);
    await page();
    pick(S.play.above_crystal);
    await waitFor(() => expect(status()).toBe(fill(S.play.status.pair, { n: "2", most: "50.0", least: "50.0" })));
    setSlider(S.play.second, "45");
    await waitFor(() => expect(status()).toBe(fill(S.play.status.pair, { n: "4", most: "25.0", least: "25.0" })));
    setSlider(S.play.second, "180");
    await waitFor(() => expect(status()).toBe(S.play.status.pair_one));
  });

  it("shows a plate cut across its axis once", async () => {
    renderWithProviders(<SparPage />);
    await page();
    pick(S.play.cut_plate);
    setSlider(S.play.plate_axis, "90");
    await waitFor(() => expect(status()).toBe(fill(S.play.status.one, { axis: "90.0" })));
  });

  it("sets up the plate cut at 45° and Huygens' two crystals at 45°", async () => {
    renderWithProviders(<SparPage />);
    await page();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[2]));
    await waitFor(() => expect(sliderText(S.play.plate_axis)).toMatch(/^45\.0\b/));
    expect(status()).toBe(fill(S.play.status.two, { s: "3.28" }));
    act(() => fireEvent.click(buttons[5]));
    await waitFor(() => expect(status()).toBe(fill(S.play.status.pair, { n: "4", most: "25.0", least: "25.0" })));
  });

  it("previews the crystal turning on the page, no controls", async () => {
    renderWithProviders(<SparPreview paused />);
    expect(await page()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

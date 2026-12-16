/**
 * The sparkling grid's page against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the grid and its filtered picture,
 * every equation explained; the model's darkening at the crossing standing
 * open, nothing held; the crossing looked at staying clear; wavy lines keeping
 * the filter's spots, and the page saying the model fails there; discs read
 * bright; and the check cases' "Set it up".
 */
import { beforeEach, describe, expect, it } from "vitest";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { HermannPage } from "./hermann-page";
import { useTried } from "./tried";

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

const H = E.hermann;

/** A figure tile's text, found by its label: the label and the number beside it. */
function tile(label: string): string {
  let node: HTMLElement | null = screen.getByText(label);
  while (node && !/\d/.test(node.textContent ?? "")) node = node.parentElement;
  return node?.textContent ?? "";
}

/** A status line with its darkening filled in, as the page writes it. */
const status = (key: keyof typeof H.status, darkening = "") => H.status[key].replace("{{darkening}}", darkening);

const setUp = async (index: number) => {
  const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
  expect(buttons).toHaveLength(5);
  fireEvent.click(buttons[index]);
};

describe("the sparkling grid", () => {
  it("shows the grid and its filtered picture, every equation explained", async () => {
    renderWithProviders(<HermannPage />);
    expect(await screen.findByRole("img", { name: H.view_grid })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: H.view_filtered })).toBeInTheDocument();
    expect(screen.getByText(H.model.numbers)).toBeInTheDocument();
    expect(screen.getByText(H.model.fails)).toBeInTheDocument();
    expect(screen.getByText(H.sweet.gaze)).toBeInTheDocument();
    expect(screen.getByText(H.computed.raster)).toBeInTheDocument();
    // Five in the model, two in the computation, five check cases.
    expect(legends()).toHaveLength(12);
    // The best line at the gaze, 5.42′ against Spillmann's 4.5′: off by a fifth, a quarter allowed.
    expect(await screen.findByText(/^off by 2\d % · allowed 25 %$/)).toBeInTheDocument();
  });

  it("says at once that the page's crossing is 0.236 darker than its line, nothing held", async () => {
    renderWithProviders(<HermannPage />);
    await screen.findByRole("img", { name: H.view_grid });
    expect(screen.queryByRole("button", { name: E.frame.show })).not.toBeInTheDocument();
    expect(screen.getByText(status("darker", "0.236"))).toBeInTheDocument();
    expect(tile(H.figures.line)).toMatch(/0\.518/);
    expect(tile(H.figures.crossing)).toMatch(/0\.283/);
    expect(tile(H.figures.centre)).toMatch(/17\.5/);
  });

  it("leaves the crossing looked at all but clear, and turns it brighter far out", async () => {
    renderWithProviders(<HermannPage />);
    await screen.findByRole("img", { name: H.view_grid });
    setSlider(H.play.eccentricity, "0");
    expect(await screen.findByText(status("darker", "0.015"))).toBeInTheDocument();
    expect(tile(H.figures.centre)).toMatch(/4\.5/);
    setSlider(H.play.eccentricity, "10");
    expect(await screen.findByText(status("brighter", "0.246"))).toBeInTheDocument();
  });

  it("keeps the filter's spots with wavy lines and says the model fails there; reads discs bright", async () => {
    renderWithProviders(<HermannPage />);
    await screen.findByRole("img", { name: H.view_grid });
    fireEvent.click(screen.getByRole("switch", { name: H.play.wavy }));
    expect(await screen.findByText(status("darker", "0.237"))).toBeInTheDocument();
    expect(screen.getByText(H.play.wavy_note)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("switch", { name: H.play.wavy }));
    fireEvent.click(screen.getByRole("switch", { name: H.play.discs }));
    expect(await screen.findByText(status("discs", "0.396"))).toBeInTheDocument();
    expect(tile(H.figures.disc)).toMatch(/0\.524/);
    expect(screen.getByText(H.play.discs_note)).toBeInTheDocument();
  });

  it("keeps a line no wider than a square", async () => {
    renderWithProviders(<HermannPage />);
    await screen.findByRole("img", { name: H.view_grid });
    setSlider(H.play.square, "0.5");
    setSlider(H.play.line, "0.9");
    await waitFor(() => expect(sliderText(H.play.line)).toMatch(/^0\.50\b/));
  });

  it("sets up the check cases: lines a degree wide at the gaze, and wavy lines", async () => {
    renderWithProviders(<HermannPage />);
    await screen.findByRole("img", { name: H.view_grid });
    await setUp(0);
    await waitFor(() => expect(sliderText(H.play.line)).toMatch(/^1\.00\b/));
    expect(sliderText(H.play.eccentricity)).toMatch(/^0\.0\b/);
    expect(screen.getByText(status("even"))).toBeInTheDocument();
    await setUp(4);
    await waitFor(() => expect(screen.getByRole("switch", { name: H.play.wavy })).toBeChecked());
    expect(screen.getByText(status("darker", "0.237"))).toBeInTheDocument();
  });
});

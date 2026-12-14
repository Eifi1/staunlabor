/**
 * The coloured shadows' page against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the wall, the view from above and the
 * chromaticity chart, every equation explained; the lit wall read as all three
 * lamps, white; a dimmed lamp through sRGB's curve; the check cases' "Set it
 * up" for the yellow shadow, the orange one and the half-shadow; the rod moved
 * a metre out.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { ShadowsPage } from "./shadows-page";
import { useTried } from "./tried";

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

const S = E.shadows;

/** A figure tile's text, found by its label: the label and the number beside it. */
function tile(label: string): string {
  let node: HTMLElement | null = screen.getByText(label);
  while (node && !/\d/.test(node.textContent ?? "")) node = node.parentElement;
  return node?.textContent ?? "";
}

/** The status line under the sliders: which lamps reach the spot, and their colour. */
const status = () =>
  screen
    .getAllByRole("status")
    .map((node) => node.textContent ?? "")
    .find((text) => text.startsWith(S.play.reach_some.split("{{")[0]) || text.startsWith(S.play.reach_none)) ?? "";
const onScreen = (r: number, g: number, b: number) =>
  S.play.screen.replace("{{r}}", String(r)).replace("{{g}}", String(g)).replace("{{b}}", String(b));

const setUp = async (index: number) => {
  const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
  expect(buttons).toHaveLength(6);
  fireEvent.click(buttons[index]);
};

describe("the coloured shadows", () => {
  it("draws the wall, the view from above and the chart, every equation explained", async () => {
    renderWithProviders(<ShadowsPage />);
    expect(await screen.findByRole("img", { name: S.wall_view })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: S.plan_view })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: S.chart_view })).toBeInTheDocument();
    expect(screen.getByText(S.model.cast)).toBeInTheDocument();
    expect(screen.getByText(S.sweet.bright)).toBeInTheDocument();
    // Five in the model, six check cases.
    expect(legends()).toHaveLength(11);
  });

  it("reads the lit wall as all three lamps together, white, and a dimmed green through sRGB's curve", async () => {
    renderWithProviders(<ShadowsPage />);
    await screen.findByRole("img", { name: S.wall_view });
    expect(status()).toMatch(/red.*green.*blue/);
    expect(status()).toContain(S.play.together.replace("{{colour}}", S.play.colours.white));
    expect(screen.getByText(onScreen(255, 255, 255))).toBeInTheDocument();
    setSlider(S.play.green, 50);
    // Half the green light: 188 of 255, not 128; no longer called white.
    expect(await screen.findByText(onScreen(255, 188, 255))).toBeInTheDocument();
    expect(status()).not.toContain(S.play.colours.white);
    expect(tile(S.figures.luminance)).toMatch(/64\.2/);
  });

  it("sets up the yellow shadow: red and green reach it, 92.8 % as bright as the wall", async () => {
    renderWithProviders(<ShadowsPage />);
    await screen.findByRole("img", { name: S.wall_view });
    await setUp(2);
    expect(await screen.findByText(onScreen(255, 255, 0))).toBeInTheDocument();
    expect(status()).toContain(S.play.together.replace("{{colour}}", S.play.colours.yellow));
    expect(status()).not.toMatch(/blue/);
    expect(tile(S.figures.luminance)).toMatch(/92\.8/);
    // The rod a metre out: its shadows twice its size, 40 cm from the red lamp's to the blue's.
    expect(tile(S.figures.scale)).toMatch(/2\.00/);
    expect(tile(S.figures.apart)).toMatch(/40\.0/);
  });

  it("sets up the green lamp at a quarter, the yellow shadow orange, and the half-shadow of 5 cm lamps", async () => {
    renderWithProviders(<ShadowsPage />);
    await screen.findByRole("img", { name: S.wall_view });
    await setUp(3);
    expect(await screen.findByText(onScreen(255, 137, 0))).toBeInTheDocument();
    expect(tile(S.figures.x)).toMatch(/0\.533/);
    await setUp(5);
    expect(await screen.findByText(onScreen(255, 255, 188))).toBeInTheDocument();
    expect(status()).toContain(S.play.partly.replace("{{lamps}}", S.play.lamp_names.blue));
    expect(tile(S.figures.penumbra)).toMatch(/50\.0/);
  });

  it("moves the hand nearer the wall: smaller shadows, closer together", async () => {
    renderWithProviders(<ShadowsPage />);
    await screen.findByRole("img", { name: S.wall_view });
    expect(tile(S.figures.scale)).toMatch(/1\.21/);
    expect(tile(S.figures.apart)).toMatch(/8\.5/);
    setSlider(S.change.distance, 0.1);
    expect(tile(S.figures.scale)).toMatch(/1\.05/);
    expect(tile(S.figures.apart)).toMatch(/2\.1/);
  });
});
